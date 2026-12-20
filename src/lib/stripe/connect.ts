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
export async function ensureExpressAccount(owner: ConnectOwner, existing: string | null, opts: {
  email?: string | null; businessName: string; nonProfit: boolean;
}): Promise<string> {
  if (existing) return existing;
  const stripe = getStripe();
  if (!stripe) throw new Error("Stripe non configuré");
  const account = await stripe.accounts.create({
    type: "express",
    country: "FR",
    email: opts.email ?? undefined,
    business_type: opts.nonProfit ? "non_profit" : undefined,
    business_profile: { name: opts.businessName },
    capabilities: { card_payments: { requested: true }, transfers: { requested: true } },
    metadata: { owner_table: owner.table, owner_id: owner.id },
  }, { idempotencyKey: `express-account-v2-${owner.table}-${owner.id}` });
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
