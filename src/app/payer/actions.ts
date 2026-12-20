"use server";
import { getSessionUser } from "@/lib/auth/session";
import { STRIPE_GENERIC_ERROR, connectErrorMessage, stripeErrorDetail } from "@/lib/stripe/errors";
import { redirect } from "next/navigation";
import { APP_NAME } from "@/config/app";
import { getCheckoutTargetByLink, getCheckoutTargetByRequest } from "@/lib/encashments/queries";
import { getBaseUrl } from "@/lib/http/base-url";
import { checkoutChoiceSchema, isMissingColumnError, planCheckout, settingsMatchDatabaseDefaults } from "@/lib/payments/checkout";
import { transferGroupFor } from "@/lib/payments/processing";
import { getStripe } from "@/lib/stripe/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export type CheckoutState = { message: string } | null;

/**
 * Démarre un paiement Stripe Checkout (mode test). Le serveur relit l'encaissement en base, recalcule
 * la répartition, la fige dans checkout_sessions, puis redirige vers la page de paiement Stripe.
 */
export async function startCheckout(_prev: CheckoutState, form: FormData): Promise<CheckoutState> {
  const source = form.get("source") === "magasin" ? "magasin" : "lien";
  const publicId = String(form.get("publicId") ?? "");
  const target = source === "magasin" ? await getCheckoutTargetByRequest(publicId) : await getCheckoutTargetByLink(publicId);
  if (!target) return { message: "Ce lien de paiement n’est plus valable." };
  const { payment } = target;
  if (!payment.paymentsOpen) return { message: "Ce vendeur n’a pas encore activé les paiements." };

  const choice = checkoutChoiceSchema.safeParse({
    organizationId: form.get("organizationId"), freeDonationCents: form.get("freeDonationCents") || 0,
    platformTipCents: form.get("platformTipCents") || 0, donorEmail: form.get("donorEmail") ?? "",
  });
  if (!choice.success) return { message: "Vérifiez le montant du don et l’adresse e-mail." };

  const priceCents = payment.requestAmountCents ?? payment.encashment.price_cents;
  if (!priceCents) return { message: "Ce lien de paiement n’est plus valable." };
  const plan = planCheckout({
    professionalKind: payment.professional.kind, title: payment.encashment.title, priceCents,
    ngoShareBps: payment.encashment.ngo_share_bps, contributionCents: payment.encashment.contribution_cents,
    allowedOrganizations: payment.organizations,
  }, choice.data, APP_NAME);
  if (!plan.ok) return { message: plan.message };

  const stripe = getStripe();
  if (!stripe) return { message: "Le paiement n’est pas encore disponible sur la plateforme." };

  const db = createSupabaseAdminClient();
  // Client connecté : le paiement apparaîtra dans son espace particulier (jamais obligatoire pour payer).
  const customer = await getSessionUser().catch(() => null);
  const baseRow = {
    encashment_id: target.encashmentId, payment_request_id: target.paymentRequestId, professional_id: target.professionalId,
    organization_id: plan.organization.id, price_cents: plan.split.priceCents, ngo_share_bps: plan.split.ngoShareBps,
    professional_contribution_cents: plan.split.professionalContributionCents, free_donation_cents: plan.split.freeDonationCents,
    platform_tip_cents: plan.split.platformTipCents, gross_cents: plan.split.grossCents, ngo_total_cents: plan.split.ngoTotalCents,
    professional_net_cents: plan.split.professionalNetCents, donor_email: choice.data.donorEmail || null,
  };
  // Réglages appliqués, figés avec le paiement (la transaction définitive ne relit jamais les réglages du moment).
  const frozenSettings = {
    commission_bps: plan.split.commissionBps, contribution_mode: plan.split.contributionMode,
    stripe_fee_bearer: plan.split.stripeFeeBearer,
  };
  let { data: row, error } = await db.from("checkout_sessions")
    .insert({ ...baseRow, ...frozenSettings, customer_user_id: customer?.id ?? null }).select("id").single();
  if (error && isMissingColumnError(error.code) && settingsMatchDatabaseDefaults(frozenSettings)) {
    // Base pas encore mise à jour (migrations des étapes 5 et 8) : ses valeurs par défaut sont ces mêmes réglages ;
    // seul le lien vers l'espace particulier est perdu pour ce paiement.
    console.error("[paiement] colonnes de l'étape 5 absentes, enregistrement sans elles");
    ({ data: row, error } = await db.from("checkout_sessions").insert(baseRow).select("id").single());
  }
  if (error || !row) {
    console.error("[paiement] enregistrement", error?.code, error?.message);
    return { message: `Le paiement n’a pas pu démarrer (erreur technique ${error?.code ?? "inconnue"}).` };
  }

  const base = await getBaseUrl();
  const back = source === "magasin" ? `/payer/r/${publicId}` : `/payer/${publicId}`;
  let url: string | null;
  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      locale: "fr",
      line_items: plan.lines.map((l) => ({
        quantity: 1,
        price_data: { currency: "eur", unit_amount: l.amountCents, product_data: { name: l.name } },
      })),
      customer_email: choice.data.donorEmail || undefined,
      client_reference_id: row.id,
      metadata: { checkout_id: row.id },
      // Les virements au pro et à l'ONG partent de ce paiement (webhook, étape 5), regroupés sous cet identifiant.
      payment_intent_data: {
        transfer_group: transferGroupFor(row.id),
        metadata: { checkout_id: row.id },
        description: `${payment.encashment.title} · ${payment.professional.public_name}`,
      },
      success_url: `${base}/payer/merci?session={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}${back}`,
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
    }, { idempotencyKey: `checkout-${row.id}` });
    await db.from("checkout_sessions").update({ stripe_checkout_session_id: session.id }).eq("id", row.id);
    url = session.url;
  } catch (e) {
    const detail = stripeErrorDetail(e);
    console.error("[paiement] stripe", detail);
    await db.from("checkout_sessions").update({ status: "failed" }).eq("id", row.id);
    const isAdmin = (await getSessionUser())?.roles.includes("admin") ?? false;
    return { message: connectErrorMessage("1", detail, isAdmin) ?? STRIPE_GENERIC_ERROR };
  }
  if (!url) return { message: "Stripe n’a pas répondu. Réessayez dans un instant." };
  redirect(url);
}
