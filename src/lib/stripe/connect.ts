import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { getBaseUrl } from "@/lib/http/base-url";
import { connectStatusFromAccount, type ConnectStatus } from "./mode";
import { getStripe } from "./server";

export type ConnectOwner = { table: "professional_profiles" | "organizations"; id: string };

/**
 * Compte Stripe Express du pro ou de l'ONG. Les clients paient la plateforme, qui reverse aussitôt
 * au pro et à l'ONG (charges et virements séparés, décision du 12 déc. 2026).
 * Accord de service complet (« full ») : Stripe refuse l'accord « recipient » entre une plateforme
 * française et des comptes français. Avec l'accord complet, Stripe exige de demander aussi la
 * capacité « card_payments » en plus de « transfers ».
 */
export interface AccountPrefill {
  /** Association : nom légal, adresse et SIREN, pour que Stripe ne les redemande pas. */
  company?: { name: string; siren?: string | null; address?: { line1: string; postalCode: string; city: string } | null };
  productDescription?: string;
  url?: string | null;
  mcc?: string;
}

export async function ensureExpressAccount(owner: ConnectOwner, existing: string | null, opts: {
  email?: string | null; businessName: string; nonProfit: boolean; prefill?: AccountPrefill;
}): Promise<string> {
  if (existing) return existing;
  const stripe = getStripe();
  if (!stripe) throw new Error("Stripe non configuré");
  const minimal = {
    type: "express" as const,
    country: "FR",
    email: opts.email ?? undefined,
    business_type: opts.nonProfit ? ("non_profit" as const) : undefined,
    business_profile: { name: opts.businessName },
    capabilities: { card_payments: { requested: true }, transfers: { requested: true } },
    metadata: { owner_table: owner.table, owner_id: owner.id },
  };
  const p = opts.prefill;
  let account;
  if (p) {
    // Tout ce que nous savons déjà est transmis à Stripe : l'inscription ne demande plus que
    // l'IBAN, la pièce d'identité du représentant et l'acceptation des conditions.
    const full = {
      ...minimal,
      business_profile: {
        name: opts.businessName,
        product_description: p.productDescription,
        url: p.url ?? undefined,
        mcc: p.mcc,
      },
      company: p.company ? {
        name: p.company.name,
        tax_id: p.company.siren || undefined,
        address: p.company.address
          ? { line1: p.company.address.line1, postal_code: p.company.address.postalCode, city: p.company.address.city, country: "FR" }
          : undefined,
      } : undefined,
    };
    try {
      account = await stripe.accounts.create(full, { idempotencyKey: `express-account-v3-full-${owner.table}-${owner.id}` });
    } catch (e) {
      // Une donnée refusée par Stripe (format de SIREN, site…) ne doit pas bloquer l'inscription :
      // on recrée le compte sans pré-remplissage, Stripe posera alors la question.
      const type = (e as { type?: string } | null)?.type;
      if (type !== "StripeInvalidRequestError") throw e;
      console.error("[stripe] pré-remplissage refusé, compte créé sans :", (e as Error).message);
    }
  }
  account ??= await stripe.accounts.create(minimal, { idempotencyKey: `express-account-v3-min-${owner.table}-${owner.id}` });
  const { error } = await createSupabaseAdminClient().from(owner.table)
    .update({ stripe_account_id: account.id }).eq("id", owner.id).is("stripe_account_id", null);
  if (error) throw new Error(`Enregistrement du compte Stripe impossible : ${error.message}`);
  return account.id;
}

/** Lien d'inscription hébergé par Stripe (à usage unique, expire vite). */
export async function onboardingUrl(accountId: string, path: string): Promise<string> {
  const stripe = getStripe();
  if (!stripe) throw new Error("Stripe non configuré");
  const base = await getBaseUrl();
  const link = await stripe.accountLinks.create({
    account: accountId,
    type: "account_onboarding",
    refresh_url: `${base}${path}?relancer=1`,
    return_url: `${base}${path}?retour=1`,
  });
  return link.url;
}

/** Relit l'état du compte chez Stripe et le recopie en base. */
export async function refreshConnectStatus(owner: ConnectOwner, accountId: string): Promise<ConnectStatus | null> {
  const stripe = getStripe();
  if (!stripe) return null;
  const status = connectStatusFromAccount(await stripe.accounts.retrieve(accountId));
  const { error } = await createSupabaseAdminClient().from(owner.table).update({
    stripe_details_submitted: status.detailsSubmitted,
    stripe_payouts_enabled: status.payoutsEnabled,
    stripe_transfers_active: status.transfersActive,
  }).eq("id", owner.id);
  if (error) console.error("[stripe] état du compte non enregistré :", error.code, error.message);
  return status;
}

/** Lien de connexion au tableau de bord Express (virements, coordonnées bancaires). */
export async function expressDashboardUrl(accountId: string): Promise<string | null> {
  const stripe = getStripe();
  if (!stripe) return null;
  try { return (await stripe.accounts.createLoginLink(accountId)).url; } catch { return null; }
}
