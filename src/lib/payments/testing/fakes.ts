/**
 * Doublures en mémoire de la base et de Stripe, pour les tests d'intégration du traitement des paiements.
 * Elles reproduisent les garanties des fonctions SQL (une transaction par paiement, un virement par
 * bénéficiaire, réservation des virements) et des clés d'idempotence Stripe.
 */
import type {
  PaymentStore, PayoutRow, RecipientAccount, RecordRefundInput, StripeGateway, TransactionRow, TransferRequest,
} from "../processing";
import type { FrozenCheckout } from "../transaction";

export interface FakeTransaction extends TransactionRow {
  stripe_payment_intent_id: string;
  status: string;
  stripe_fee_cents: number;
  professional_net_cents: number;
  ngo_total_cents: number;
  platform_net_cents: number;
}

export class FakeStore implements PaymentStore {
  events = new Map<string, { type: string; processed: boolean }>();
  checkouts = new Map<string, FrozenCheckout>();
  transactions = new Map<string, FakeTransaction>();
  payouts: (PayoutRow & { last_error: string | null; attempts: number })[] = [];
  refunds: RecordRefundInput[] = [];
  disputes: { transactionId: string; stripeDisputeId: string }[] = [];
  recipients = new Map<string, { stripeAccountId: string | null; ready: boolean }>();
  /** Simule une coupure : fait échouer l'écriture « virement envoyé » une fois. */
  failNextMarkSent = false;
  private seq = 0;

  async beginEvent(id: string, type: string) {
    const e = this.events.get(id);
    if (e?.processed) return "processed" as const;
    if (!e) this.events.set(id, { type, processed: false });
    return "new" as const;
  }
  async finishEvent(id: string) { this.events.get(id)!.processed = true; }
  async getCheckout(id: string) { return this.checkouts.get(id) ?? null; }
  async closeCheckout(id: string, status: "expired" | "failed") {
    const c = this.checkouts.get(id);
    if (c && c.status === "open") c.status = status;
  }
  async recordPayment(i: Parameters<PaymentStore["recordPayment"]>[0]) {
    const c = this.checkouts.get(i.checkoutId);
    if (!c) throw new Error("checkout inconnu");
    const existing = [...this.transactions.values()].find((t) => t.checkout_session_id === i.checkoutId);
    if (existing) return existing.id;
    // Contrainte d'équilibre de la table transactions.
    if (c.gross_cents !== c.ngo_total_cents + i.professionalNetCents + i.platformNetCents + i.stripeFeeCents) {
      throw new Error("split_balances");
    }
    const id = `tx_${++this.seq}`;
    this.transactions.set(id, {
      id, checkout_session_id: c.id, stripe_charge_id: i.stripeChargeId, stripe_payment_intent_id: i.stripePaymentIntentId,
      currency: c.currency, gross_cents: c.gross_cents, platform_tip_cents: c.platform_tip_cents, refunded_cents: 0,
      status: "succeeded", stripe_fee_cents: i.stripeFeeCents, professional_net_cents: i.professionalNetCents,
      ngo_total_cents: c.ngo_total_cents, platform_net_cents: i.platformNetCents,
    });
    c.status = "completed";
    const base = { transaction_id: id, status: "pending" as const, stripe_transfer_id: null, reversed_cents: 0, last_error: null, attempts: 0 };
    if (i.professionalNetCents > 0) this.payouts.push({ ...base, id: `po_${id}_pro`, recipient_type: "professional",
      professional_id: "pro_1", organization_id: null, amount_cents: i.professionalNetCents, idempotency_key: `virement-${id}-pro` });
    if (c.ngo_total_cents > 0) this.payouts.push({ ...base, id: `po_${id}_ong`, recipient_type: "organization",
      professional_id: null, organization_id: "org_1", amount_cents: c.ngo_total_cents, idempotency_key: `virement-${id}-ong` });
    return id;
  }
  async getTransaction(id: string) { const t = this.transactions.get(id); return t ? { ...t } : null; }
  async findTransactionByPayment(ref: { chargeId?: string | null; paymentIntentId?: string | null }) {
    const t = [...this.transactions.values()].find((x) =>
      (ref.chargeId && x.stripe_charge_id === ref.chargeId) || (ref.paymentIntentId && x.stripe_payment_intent_id === ref.paymentIntentId));
    return t ? { ...t } : null;
  }
  async listPayouts(transactionId: string) { return this.payouts.filter((p) => p.transaction_id === transactionId).map((p) => ({ ...p })); }
  async listUnsentPayouts(filter?: { organizationId?: string; professionalId?: string }) {
    return this.payouts.filter((p) => (p.status === "pending" || p.status === "failed")
      && (!filter?.organizationId || p.organization_id === filter.organizationId)
      && (!filter?.professionalId || p.professional_id === filter.professionalId)).map((p) => ({ ...p }));
  }
  async getRecipient(p: PayoutRow): Promise<RecipientAccount> {
    const key = p.recipient_type === "organization" ? p.organization_id! : p.professional_id!;
    const r = this.recipients.get(key) ?? { stripeAccountId: null, ready: false };
    return { table: p.recipient_type === "organization" ? "organizations" : "professional_profiles", ownerId: key, ...r };
  }
  private payout(id: string) { return this.payouts.find((p) => p.id === id)!; }
  async claimPayout(id: string) {
    const p = this.payout(id);
    if (p.status !== "pending" && p.status !== "failed") return false;
    p.status = "in_transit"; p.attempts++;
    return true;
  }
  async markPayoutSent(id: string, transferId: string) {
    if (this.failNextMarkSent) { this.failNextMarkSent = false; throw new Error("coupure base"); }
    Object.assign(this.payout(id), { status: "paid", stripe_transfer_id: transferId, last_error: null });
  }
  async markPayoutWaiting(id: string, reason: string) {
    const p = this.payout(id);
    if (p.status === "pending" || p.status === "failed") Object.assign(p, { status: "pending", last_error: reason });
  }
  async markPayoutFailed(id: string, reason: string) { Object.assign(this.payout(id), { status: "failed", last_error: reason }); }
  async listUnrecordedCheckoutSessions() {
    const recorded = new Set([...this.transactions.values()].map((t) => t.checkout_session_id));
    return [...this.checkouts.values()].filter((c) => !recorded.has(c.id) && c.status !== "expired" && c.status !== "failed")
      .map((c) => `cs_${c.id}`);
  }
  async hasRefund(id: string) { return this.refunds.some((r) => r.stripeRefundId === id); }
  async recordRefund(i: RecordRefundInput) {
    if (await this.hasRefund(i.stripeRefundId)) return;
    const t = this.transactions.get(i.transactionId)!;
    if (t.refunded_cents !== i.expectedRefundedBeforeCents) throw new Error("remboursement concurrent");
    this.refunds.push(i);
    t.refunded_cents += i.amountCents;
    t.status = t.refunded_cents >= t.gross_cents ? "refunded" : "partially_refunded";
    const p = this.payouts.find((x) => x.transaction_id === t.id && x.recipient_type === "professional");
    if (p) {
      p.reversed_cents += i.reversedCents;
      if (i.withheldCents > 0) {
        if (i.withheldCents === p.amount_cents) p.status = "canceled"; else p.amount_cents -= i.withheldCents;
      }
    }
  }
  async markDisputed(transactionId: string, d: { stripeDisputeId: string }) {
    this.transactions.get(transactionId)!.status = "disputed";
    this.disputes.push({ transactionId, stripeDisputeId: d.stripeDisputeId });
  }
}

export interface FakeTransfer extends TransferRequest { id: string; reversedCents: number }

export class FakeStripe implements StripeGateway {
  payments = new Map<string, { status: string; amountReceivedCents: number; currency: string; chargeId: string | null; feeCents: number | null }>();
  transfers: FakeTransfer[] = [];
  reversals: { id: string; transferId: string; amountCents: number; key: string }[] = [];
  refundsByCharge = new Map<string, { id: string; amountCents: number; status: string }[]>();
  /** Comptes qui deviennent actifs quand on relit leur état chez Stripe. */
  activeAccounts = new Set<string>();
  failTransfersTo = new Set<string>();
  failReversals = false;
  private idem = new Map<string, string>();
  private seq = 0;

  async getPayment(id: string) {
    const p = this.payments.get(id);
    if (!p) throw new Error("paiement inconnu");
    return { ...p };
  }
  sessions = new Map<string, unknown>();
  async getCheckoutSession(id: string) {
    const s = this.sessions.get(id);
    if (!s) throw new Error("session inconnue");
    return s;
  }
  async findTransfer(transferGroup: string, payoutId: string) {
    return this.transfers.find((t) => t.transferGroup === transferGroup && t.payoutId === payoutId)?.id ?? null;
  }
  async createTransfer(r: TransferRequest) {
    const prior = this.idem.get(r.idempotencyKey);
    if (prior) return prior;
    if (this.failTransfersTo.has(r.destination)) throw new Error("Stripe : virement refusé");
    const id = `tr_${++this.seq}`;
    this.transfers.push({ ...r, id, reversedCents: 0 });
    this.idem.set(r.idempotencyKey, id);
    return id;
  }
  /** Comme l'API Stripe : du plus récent au plus ancien. */
  async listRefunds(chargeId: string) { return [...(this.refundsByCharge.get(chargeId) ?? [])].reverse(); }
  async reverseTransfer(transferId: string, amountCents: number, key: string) {
    const prior = this.reversals.find((r) => r.key === key);
    if (prior) return prior.id;
    if (this.failReversals) throw new Error("Solde insuffisant sur le compte connecté");
    const t = this.transfers.find((x) => x.id === transferId)!;
    if (t.reversedCents + amountCents > t.amountCents) throw new Error("reprise supérieure au virement");
    t.reversedCents += amountCents;
    const id = `trr_${++this.seq}`;
    this.reversals.push({ id, transferId, amountCents, key });
    return id;
  }
  async refreshRecipient(r: RecipientAccount) {
    return Boolean(r.stripeAccountId && this.activeAccounts.has(r.stripeAccountId));
  }
}
