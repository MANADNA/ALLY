import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type { PaymentStore, PayoutRow, RecipientAccount, TransactionRow } from "./processing";
import type { FrozenCheckout } from "./transaction";

const PAYOUT_COLUMNS =
  "id, transaction_id, recipient_type, professional_id, organization_id, amount_cents, status, idempotency_key, stripe_transfer_id, reversed_cents";
const TX_COLUMNS = "id, checkout_session_id, stripe_charge_id, currency, gross_cents, platform_tip_cents, refunded_cents";
const CHECKOUT_COLUMNS =
  "id, status, currency, price_cents, ngo_share_bps, professional_contribution_cents, free_donation_cents, platform_tip_cents, " +
  "gross_cents, ngo_total_cents, professional_net_cents, commission_bps, contribution_mode, stripe_fee_bearer";

function fail(what: string, error: { code?: string; message: string } | null): never {
  throw new Error(`[base] ${what} : ${error?.code ?? ""} ${error?.message ?? "erreur inconnue"}`.trim());
}

/** Les montants bigint arrivent parfois en texte : on les convertit en entiers sûrs. */
function toInt(v: unknown): number {
  const n = typeof v === "string" ? Number(v) : (v as number);
  if (!Number.isSafeInteger(n)) throw new Error(`Montant invalide reçu de la base : ${String(v)}`);
  return n;
}

function payout(r: Record<string, unknown>): PayoutRow {
  return { ...(r as unknown as PayoutRow), amount_cents: toInt(r.amount_cents), reversed_cents: toInt(r.reversed_cents) };
}
function transaction(r: Record<string, unknown>): TransactionRow {
  return {
    ...(r as unknown as TransactionRow),
    gross_cents: toInt(r.gross_cents), platform_tip_cents: toInt(r.platform_tip_cents), refunded_cents: toInt(r.refunded_cents),
  };
}

/** Accès base des traitements de paiement, avec la clé de service (écritures d'argent côté serveur uniquement). */
export function createPaymentStore(db: SupabaseClient = createSupabaseAdminClient()): PaymentStore {
  return {
    async beginEvent(id, type) {
      const { error } = await db.from("stripe_events").upsert({ id, type }, { onConflict: "id", ignoreDuplicates: true });
      if (error) fail("enregistrement de l'événement", error);
      const { data, error: e2 } = await db.from("stripe_events").select("processed_at").eq("id", id).single();
      if (e2) fail("lecture de l'événement", e2);
      return data.processed_at ? "processed" : "new";
    },
    async finishEvent(id) {
      const { error } = await db.from("stripe_events").update({ processed_at: new Date().toISOString() }).eq("id", id);
      if (error) fail("fin de traitement de l'événement", error);
    },
    async getCheckout(id) {
      const { data, error } = await db.from("checkout_sessions").select(CHECKOUT_COLUMNS).eq("id", id).maybeSingle();
      if (error) fail("lecture du paiement", error);
      if (!data) return null;
      const r = data as unknown as Record<string, unknown>;
      const ints = ["price_cents", "ngo_share_bps", "professional_contribution_cents", "free_donation_cents", "platform_tip_cents",
        "gross_cents", "ngo_total_cents", "professional_net_cents", "commission_bps"] as const;
      const out = { ...r } as Record<string, unknown>;
      for (const k of ints) out[k] = toInt(r[k]);
      return out as unknown as FrozenCheckout;
    },
    async closeCheckout(id, status) {
      const { error } = await db.from("checkout_sessions").update({ status }).eq("id", id).eq("status", "open");
      if (error) fail("clôture du paiement", error);
    },
    async recordPayment(i) {
      const { data, error } = await db.rpc("record_checkout_payment", {
        p_checkout_id: i.checkoutId,
        p_stripe_checkout_session_id: i.stripeCheckoutSessionId,
        p_stripe_payment_intent_id: i.stripePaymentIntentId,
        p_stripe_charge_id: i.stripeChargeId,
        p_stripe_fee_cents: i.stripeFeeCents,
        p_commission_cents: i.commissionCents,
        p_ngo_share_cents: i.ngoShareCents,
        p_professional_net_cents: i.professionalNetCents,
        p_platform_net_cents: i.platformNetCents,
      });
      if (error || typeof data !== "string") fail("enregistrement de la transaction", error);
      return data;
    },
    async getTransaction(id) {
      const { data, error } = await db.from("transactions").select(TX_COLUMNS).eq("id", id).maybeSingle();
      if (error) fail("lecture de la transaction", error);
      return data ? transaction(data) : null;
    },
    async findTransactionByPayment({ chargeId, paymentIntentId }) {
      for (const [col, val] of [["stripe_charge_id", chargeId], ["stripe_payment_intent_id", paymentIntentId]] as const) {
        if (!val) continue;
        const { data, error } = await db.from("transactions").select(TX_COLUMNS).eq(col, val).maybeSingle();
        if (error) fail("recherche de la transaction", error);
        if (data) return transaction(data);
      }
      return null;
    },
    async listPayouts(transactionId) {
      const { data, error } = await db.from("payouts").select(PAYOUT_COLUMNS).eq("transaction_id", transactionId).order("recipient_type");
      if (error) fail("lecture des virements", error);
      return (data ?? []).map(payout);
    },
    async listUnsentPayouts(filter) {
      const stale = new Date(Date.now() - 10 * 60 * 1000).toISOString();
      let q = db.from("payouts").select(PAYOUT_COLUMNS)
        .or(`status.in.(pending,failed),and(status.eq.in_transit,updated_at.lt.${stale})`)
        .order("created_at").limit(200);
      if (filter?.organizationId) q = q.eq("organization_id", filter.organizationId);
      if (filter?.professionalId) q = q.eq("professional_id", filter.professionalId);
      const { data, error } = await q;
      if (error) fail("lecture des virements à envoyer", error);
      return (data ?? []).map(payout);
    },
    async getRecipient(p): Promise<RecipientAccount> {
      const table = p.recipient_type === "organization" ? "organizations" : "professional_profiles";
      const ownerId = (p.recipient_type === "organization" ? p.organization_id : p.professional_id) ?? "";
      const { data, error } = await db.from(table)
        .select("stripe_account_id, stripe_details_submitted, stripe_transfers_active").eq("id", ownerId).single();
      if (error) fail("lecture du bénéficiaire", error);
      return {
        table, ownerId, stripeAccountId: data.stripe_account_id ?? null,
        ready: Boolean(data.stripe_details_submitted && data.stripe_transfers_active),
      };
    },
    async claimPayout(id) {
      const { data, error } = await db.rpc("claim_payout", { p_payout_id: id });
      if (error) fail("réservation du virement", error);
      return data === true;
    },
    async markPayoutSent(id, transferId) {
      const { error } = await db.from("payouts")
        .update({ status: "paid", stripe_transfer_id: transferId, last_error: null, updated_at: new Date().toISOString() }).eq("id", id);
      if (error) fail("virement envoyé", error);
    },
    async markPayoutWaiting(id, reason) {
      const { error } = await db.from("payouts")
        .update({ status: "pending", last_error: reason, updated_at: new Date().toISOString() })
        .eq("id", id).in("status", ["pending", "failed"]);
      if (error) fail("virement en attente", error);
    },
    async markPayoutFailed(id, reason) {
      const { error } = await db.from("payouts")
        .update({ status: "failed", last_error: reason, updated_at: new Date().toISOString() }).eq("id", id);
      if (error) fail("virement en échec", error);
    },
    async listUnrecordedCheckoutSessions() {
      const since = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
      const { data, error } = await db.from("checkout_sessions").select("id, stripe_checkout_session_id")
        .in("status", ["open", "completed"]).not("stripe_checkout_session_id", "is", null)
        .gte("created_at", since).order("created_at").limit(200);
      if (error) fail("lecture des paiements à rattraper", error);
      const rows = data ?? [];
      if (rows.length === 0) return [];
      const { data: txs, error: e2 } = await db.from("transactions").select("checkout_session_id")
        .in("checkout_session_id", rows.map((r) => r.id));
      if (e2) fail("lecture des transactions", e2);
      const done = new Set((txs ?? []).map((t) => t.checkout_session_id));
      return rows.filter((r) => !done.has(r.id)).map((r) => r.stripe_checkout_session_id as string);
    },
    async hasRefund(stripeRefundId) {
      const { data, error } = await db.from("refunds").select("id").eq("stripe_refund_id", stripeRefundId).maybeSingle();
      if (error) fail("lecture du remboursement", error);
      return Boolean(data);
    },
    async recordRefund(i) {
      const { error } = await db.rpc("record_refund", {
        p_transaction_id: i.transactionId,
        p_stripe_refund_id: i.stripeRefundId,
        p_expected_refunded_before: i.expectedRefundedBeforeCents,
        p_amount_cents: i.amountCents,
        p_platform_cents: i.platformCents,
        p_professional_cents: i.professionalCents,
        p_reversed_cents: i.reversedCents,
        p_withheld_cents: i.withheldCents,
        p_professional_debt_cents: i.professionalDebtCents,
        p_stripe_transfer_reversal_id: i.stripeTransferReversalId,
        p_status: i.status,
        p_note: i.note,
      });
      if (error) fail("enregistrement du remboursement", error);
    },
    async markDisputed(transactionId, d) {
      const { error } = await db.from("transactions").update({ status: "disputed" }).eq("id", transactionId);
      if (error) fail("litige sur la transaction", error);
      const { error: e2 } = await db.from("disputes").insert({
        transaction_id: transactionId, kind: "chargeback", amount_cents: d.amountCents > 0 ? d.amountCents : null,
        reason: `Contestation Stripe ${d.stripeDisputeId}${d.reason ? ` (${d.reason})` : ""}`,
      });
      if (e2) fail("enregistrement du litige", e2);
    },
  };
}
