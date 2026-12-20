import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { retryUnsentPayouts } from "./processing";
import { createPaymentStore } from "./store";
import { createStripeGateway } from "./stripe-gateway";
import { getStripe } from "@/lib/stripe/server";

export type PayoutOwner = { organizationId: string } | { professionalId: string };

/** Envoie les virements qui attendaient ce bénéficiaire (appelé quand son compte Stripe devient actif). */
export async function releaseWaitingPayouts(owner: PayoutOwner): Promise<void> {
  const stripe = getStripe();
  if (!stripe) return;
  try {
    await retryUnsentPayouts({ store: createPaymentStore(), stripe: createStripeGateway(stripe) }, owner);
  } catch (e) {
    console.error("[virement] relance", e instanceof Error ? e.message : e);
  }
}

export interface PayoutSummary { sentCents: number; waitingCents: number; waitingCount: number }

/** Totaux des virements d'un bénéficiaire : déjà envoyés et en attente (montants en centimes). */
export async function payoutSummary(owner: PayoutOwner): Promise<PayoutSummary> {
  const db = createSupabaseAdminClient();
  let q = db.from("payouts").select("amount_cents, reversed_cents, status");
  q = "organizationId" in owner ? q.eq("organization_id", owner.organizationId) : q.eq("professional_id", owner.professionalId);
  const { data, error } = await q;
  if (error) {
    console.error("[virement] totaux", error.code, error.message);
    return { sentCents: 0, waitingCents: 0, waitingCount: 0 };
  }
  const summary: PayoutSummary = { sentCents: 0, waitingCents: 0, waitingCount: 0 };
  for (const p of data ?? []) {
    const amount = Number(p.amount_cents);
    if (p.status === "paid") summary.sentCents += amount - Number(p.reversed_cents);
    else if (p.status !== "canceled") { summary.waitingCents += amount; summary.waitingCount++; }
  }
  return summary;
}
