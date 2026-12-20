/**
 * Traitement des événements Stripe (étape 5) : paiement confirmé → transaction figée → virements,
 * remboursements, litiges. Ce module ne parle ni à Stripe ni à la base directement : il passe par
 * deux interfaces (PaymentStore, StripeGateway), ce qui permet de le tester de bout en bout sans réseau.
 *
 * Idempotence, à trois niveaux :
 * 1. chaque événement Stripe n'est traité qu'une fois (table stripe_events) ;
 * 2. une tentative de paiement ne donne qu'une transaction, un virement par bénéficiaire (contraintes SQL) ;
 * 3. chaque virement est réservé avant l'envoi et porte une clé d'idempotence Stripe ; en cas de doute
 *    (coupure après l'envoi), on vérifie chez Stripe qu'il n'est pas déjà parti avant de le renvoyer.
 */
import { buildFinalSplit, type FrozenCheckout } from "./transaction";
import { planRefund } from "./refund";

export type PayoutStatus = "pending" | "in_transit" | "paid" | "failed" | "canceled";

export interface PayoutRow {
  id: string;
  transaction_id: string;
  recipient_type: "professional" | "organization";
  professional_id: string | null;
  organization_id: string | null;
  amount_cents: number;
  status: PayoutStatus;
  idempotency_key: string;
  stripe_transfer_id: string | null;
  reversed_cents: number;
}

export interface TransactionRow {
  id: string;
  checkout_session_id: string | null;
  stripe_charge_id: string | null;
  currency: string;
  gross_cents: number;
  platform_tip_cents: number;
  refunded_cents: number;
}

export interface RecipientAccount {
  /** Table propriétaire du compte Stripe. */
  table: "professional_profiles" | "organizations";
  ownerId: string;
  stripeAccountId: string | null;
  /** Inscription Stripe terminée et virements actifs, d'après la base. */
  ready: boolean;
}

export interface RecordPaymentInput {
  checkoutId: string;
  stripeCheckoutSessionId: string | null;
  stripePaymentIntentId: string;
  stripeChargeId: string;
  stripeFeeCents: number;
  commissionCents: number;
  ngoShareCents: number;
  professionalNetCents: number;
  platformNetCents: number;
}

export interface RecordRefundInput {
  transactionId: string;
  stripeRefundId: string;
  expectedRefundedBeforeCents: number;
  amountCents: number;
  platformCents: number;
  professionalCents: number;
  reversedCents: number;
  withheldCents: number;
  professionalDebtCents: number;
  stripeTransferReversalId: string | null;
  status: "done" | "needs_review";
  note: string | null;
}

export interface PaymentStore {
  /** Inscrit l'événement s'il est nouveau. « processed » s'il a déjà été traité jusqu'au bout. */
  beginEvent(id: string, type: string): Promise<"new" | "processed">;
  finishEvent(id: string): Promise<void>;
  getCheckout(id: string): Promise<FrozenCheckout | null>;
  /** Passe une tentative encore ouverte à « expirée » ou « échouée ». */
  closeCheckout(id: string, status: "expired" | "failed"): Promise<void>;
  recordPayment(input: RecordPaymentInput): Promise<string>;
  getTransaction(id: string): Promise<TransactionRow | null>;
  findTransactionByPayment(ref: { chargeId?: string | null; paymentIntentId?: string | null }): Promise<TransactionRow | null>;
  listPayouts(transactionId: string): Promise<PayoutRow[]>;
  /** Virements non envoyés (en attente, échoués, ou restés « en cours » après une coupure). */
  listUnsentPayouts(filter?: { organizationId?: string; professionalId?: string }): Promise<PayoutRow[]>;
  getRecipient(payout: PayoutRow): Promise<RecipientAccount>;
  claimPayout(id: string): Promise<boolean>;
  markPayoutSent(id: string, stripeTransferId: string): Promise<void>;
  /** Remet le virement en attente, avec la raison (ex. ONG pas encore inscrite). */
  markPayoutWaiting(id: string, reason: string): Promise<void>;
  markPayoutFailed(id: string, reason: string): Promise<void>;
  /** Sessions Stripe des paiements récents (30 jours) qui n'ont pas encore de transaction. */
  listUnrecordedCheckoutSessions(): Promise<string[]>;
  hasRefund(stripeRefundId: string): Promise<boolean>;
  recordRefund(input: RecordRefundInput): Promise<void>;
  markDisputed(transactionId: string, dispute: { stripeDisputeId: string; amountCents: number; reason: string | null }): Promise<void>;
}

export interface PaymentDetails {
  status: string;
  amountReceivedCents: number;
  currency: string;
  chargeId: string | null;
  /** Frais Stripe réels du paiement, null si Stripe ne les a pas encore calculés. */
  feeCents: number | null;
}

export interface TransferRequest {
  amountCents: number;
  currency: string;
  destination: string;
  transferGroup: string;
  sourceChargeId: string | null;
  payoutId: string;
  transactionId: string;
  idempotencyKey: string;
}

export interface StripeGateway {
  getPayment(paymentIntentId: string): Promise<PaymentDetails>;
  /** Relit une session Checkout chez Stripe (objet brut, comme dans un événement). */
  getCheckoutSession(sessionId: string): Promise<unknown>;
  /** Cherche un virement déjà créé pour ce versement (métadonnée payout_id), pour ne jamais payer deux fois. */
  findTransfer(transferGroup: string, payoutId: string): Promise<string | null>;
  createTransfer(req: TransferRequest): Promise<string>;
  listRefunds(chargeId: string): Promise<{ id: string; amountCents: number; status: string }[]>;
  reverseTransfer(transferId: string, amountCents: number, idempotencyKey: string, metadata: Record<string, string>): Promise<string>;
  /** Relit chez Stripe l'état du compte du bénéficiaire, l'enregistre, et dit s'il peut recevoir des virements. */
  refreshRecipient(recipient: RecipientAccount): Promise<boolean>;
}

export interface Deps {
  store: PaymentStore;
  stripe: StripeGateway;
  log?: (message: string, detail?: unknown) => void;
}

/** Forme minimale d'un événement Stripe (déjà vérifié par signature). */
export interface StripeEventLike {
  id: string;
  type: string;
  livemode: boolean;
  data: { object: unknown };
}

export type EventOutcome = "handled" | "ignored" | "already_processed";

export const WAITING_RECIPIENT = "En attente : le bénéficiaire n’a pas terminé son inscription Stripe.";

export function transferGroupFor(checkoutId: string): string {
  return `paiement_${checkoutId}`;
}

type Obj = Record<string, unknown>;
const asObj = (v: unknown): Obj => (v && typeof v === "object" ? (v as Obj) : {});
const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);
const idOf = (v: unknown): string | null => str(v) ?? str(asObj(v).id);

/** Point d'entrée : traite un événement Stripe vérifié, une seule fois. Lève une erreur pour que Stripe réessaie. */
export async function processStripeEvent(event: StripeEventLike, deps: Deps): Promise<EventOutcome> {
  if ((await deps.store.beginEvent(event.id, event.type)) === "processed") return "already_processed";
  const outcome = await dispatch(event, deps);
  await deps.store.finishEvent(event.id);
  return outcome;
}

async function dispatch(event: StripeEventLike, deps: Deps): Promise<EventOutcome> {
  const o = asObj(event.data.object);
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      return handleCheckoutPaid(o, deps);
    case "checkout.session.expired":
    case "checkout.session.async_payment_failed": {
      const checkoutId = str(asObj(o.metadata).checkout_id);
      if (!checkoutId) return "ignored";
      await deps.store.closeCheckout(checkoutId, event.type === "checkout.session.expired" ? "expired" : "failed");
      return "handled";
    }
    case "charge.refunded":
      return handleChargeRefunded(o, deps);
    case "charge.dispute.created":
      return handleDispute(o, deps);
    case "account.updated":
      return handleAccountUpdated(o, deps);
    default:
      return "ignored";
  }
}

/**
 * Enregistre un paiement Checkout payé et envoie ses virements. Utilisé par le webhook, et en filet de
 * sécurité par la page de remerciement et la relance quotidienne (session relue chez Stripe).
 * Rejouable sans risque : une seule transaction et un seul virement par bénéficiaire.
 */
export async function recordPaidCheckoutSession(session: unknown, deps: Deps): Promise<EventOutcome> {
  return handleCheckoutPaid(asObj(session), deps);
}

async function handleCheckoutPaid(session: Obj, deps: Deps): Promise<EventOutcome> {
  const checkoutId = str(asObj(session.metadata).checkout_id);
  if (!checkoutId) return "ignored"; // paiement qui ne vient pas de la plateforme
  // Moyens de paiement différés : on attend « async_payment_succeeded ».
  if (session.payment_status !== "paid") return "ignored";
  const paymentIntentId = idOf(session.payment_intent);
  if (!paymentIntentId) throw new Error(`Paiement ${checkoutId} sans PaymentIntent`);

  const checkout = await deps.store.getCheckout(checkoutId);
  if (!checkout) throw new Error(`Tentative de paiement ${checkoutId} introuvable`);

  const payment = await deps.stripe.getPayment(paymentIntentId);
  if (payment.status !== "succeeded") return "ignored";
  if (!payment.chargeId) throw new Error(`Paiement ${paymentIntentId} sans charge`);
  if (payment.feeCents === null) throw new Error(`Frais Stripe pas encore disponibles pour ${paymentIntentId}`);

  const split = buildFinalSplit(checkout, {
    amountCents: payment.amountReceivedCents, currency: payment.currency, stripeFeeCents: payment.feeCents,
  });
  const transactionId = await deps.store.recordPayment({
    checkoutId,
    stripeCheckoutSessionId: str(session.id),
    stripePaymentIntentId: paymentIntentId,
    stripeChargeId: payment.chargeId,
    stripeFeeCents: split.stripeFeeCents,
    commissionCents: split.commissionCents,
    ngoShareCents: split.ngoShareCents,
    professionalNetCents: split.professionalNetCents,
    platformNetCents: split.platformNetCents,
  });
  await sendTransactionPayouts(transactionId, deps);
  return "handled";
}

/** Envoie les virements d'une transaction qui ne sont pas encore partis. */
export async function sendTransactionPayouts(transactionId: string, deps: Deps): Promise<void> {
  const tx = await deps.store.getTransaction(transactionId);
  if (!tx) throw new Error(`Transaction ${transactionId} introuvable`);
  const failures: string[] = [];
  for (const payout of await deps.store.listPayouts(transactionId)) {
    if (payout.status === "paid" || payout.status === "canceled") continue;
    const r = await sendPayout(payout, tx, deps);
    if (r === "failed") failures.push(payout.recipient_type);
  }
  // Un virement en échec fait échouer le traitement : Stripe renverra l'événement plus tard.
  if (failures.length) throw new Error(`Virement(s) en échec : ${failures.join(", ")}`);
}

export type PayoutResult = "sent" | "waiting" | "failed" | "skipped";

/** Envoie un virement Stripe, une seule fois quoi qu'il arrive. */
export async function sendPayout(payout: PayoutRow, tx: TransactionRow, deps: Deps): Promise<PayoutResult> {
  const { store, stripe } = deps;
  const recipient = await store.getRecipient(payout);
  let ready = recipient.ready && Boolean(recipient.stripeAccountId);
  if (!ready && recipient.stripeAccountId) {
    // La base peut être en retard sur Stripe (inscription terminée sans retour sur la plateforme).
    ready = await stripe.refreshRecipient(recipient).catch(() => false);
  }
  if (!ready || !recipient.stripeAccountId) {
    // Part de l'ONG (ou du pro) gardée sur le compte de la plateforme jusqu'à son inscription.
    await store.markPayoutWaiting(payout.id, WAITING_RECIPIENT);
    return "waiting";
  }
  if (!tx.checkout_session_id) throw new Error(`Transaction ${tx.id} sans tentative de paiement`);
  if (!(await store.claimPayout(payout.id))) return "skipped"; // déjà pris en charge ailleurs

  const transferGroup = transferGroupFor(tx.checkout_session_id);
  try {
    const existing = await stripe.findTransfer(transferGroup, payout.id);
    const transferId = existing ?? await stripe.createTransfer({
      amountCents: payout.amount_cents,
      currency: tx.currency,
      destination: recipient.stripeAccountId,
      transferGroup,
      sourceChargeId: tx.stripe_charge_id,
      payoutId: payout.id,
      transactionId: tx.id,
      idempotencyKey: payout.idempotency_key,
    });
    await store.markPayoutSent(payout.id, transferId);
    return "sent";
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    deps.log?.("[virement] échec", { payout: payout.id, message });
    await store.markPayoutFailed(payout.id, message.slice(0, 500));
    return "failed";
  }
}

/** Relance les virements en attente ou en échec (ONG qui vient de s'inscrire, relance quotidienne…). */
export async function retryUnsentPayouts(deps: Deps, filter?: { organizationId?: string; professionalId?: string }) {
  const counts = { sent: 0, waiting: 0, failed: 0, skipped: 0 } satisfies Record<PayoutResult, number>;
  for (const payout of await deps.store.listUnsentPayouts(filter)) {
    const tx = await deps.store.getTransaction(payout.transaction_id);
    if (!tx) continue;
    counts[await sendPayout(payout, tx, deps)]++;
  }
  return counts;
}

/**
 * Rattrapage : enregistre les paiements payés dont le webhook n'est pas arrivé (webhook pas encore
 * configuré, panne…). Chaque session est relue chez Stripe : rien ne vient du navigateur.
 */
export async function reconcileCheckouts(deps: Deps): Promise<{ recorded: number; pending: number; failed: number }> {
  const counts = { recorded: 0, pending: 0, failed: 0 };
  for (const sessionId of await deps.store.listUnrecordedCheckoutSessions()) {
    try {
      const outcome = await recordPaidCheckoutSession(await deps.stripe.getCheckoutSession(sessionId), deps);
      if (outcome === "handled") counts.recorded++; else counts.pending++;
    } catch (e) {
      counts.failed++;
      deps.log?.("[rattrapage] échec", { sessionId, message: e instanceof Error ? e.message : String(e) });
    }
  }
  return counts;
}

async function handleAccountUpdated(account: Obj, deps: Deps): Promise<EventOutcome> {
  const meta = asObj(account.metadata);
  const table = str(meta.owner_table);
  const ownerId = str(meta.owner_id);
  if (!ownerId || (table !== "organizations" && table !== "professional_profiles")) return "ignored";
  await retryUnsentPayouts(deps, table === "organizations" ? { organizationId: ownerId } : { professionalId: ownerId });
  return "handled";
}

async function handleChargeRefunded(charge: Obj, deps: Deps): Promise<EventOutcome> {
  const chargeId = str(charge.id);
  if (!chargeId) return "ignored";
  const tx = await deps.store.findTransactionByPayment({ chargeId, paymentIntentId: idOf(charge.payment_intent) });
  if (!tx) {
    // Paiement de la plateforme pas (encore) enregistré : on réessaiera s'il vient de chez nous.
    const ours = Boolean(str(asObj(charge.metadata).checkout_id)) || (str(charge.transfer_group)?.startsWith("paiement_") ?? false);
    if (ours) throw new Error(`Remboursement reçu avant le paiement ${chargeId}`);
    return "ignored";
  }
  const refunds = (await deps.stripe.listRefunds(chargeId))
    .filter((r) => r.status === "succeeded" || r.status === "pending")
    .reverse(); // du plus ancien au plus récent
  for (const refund of refunds) await applyRefund(tx.id, refund, deps);
  return "handled";
}

/** Applique un remboursement Stripe selon la règle « l'ONG garde sa part, le pro rembourse ». */
export async function applyRefund(transactionId: string, refund: { id: string; amountCents: number }, deps: Deps): Promise<void> {
  const { store, stripe } = deps;
  if (await store.hasRefund(refund.id)) return;
  const tx = await store.getTransaction(transactionId);
  if (!tx) throw new Error(`Transaction ${transactionId} introuvable`);
  const proPayout = (await store.listPayouts(transactionId)).find((p) => p.recipient_type === "professional") ?? null;
  if (proPayout?.status === "in_transit") throw new Error("Virement du professionnel en cours d’envoi : nouvel essai plus tard");

  const plan = planRefund({
    grossCents: tx.gross_cents,
    platformTipCents: tx.platform_tip_cents,
    refundedBeforeCents: tx.refunded_cents,
    professionalPayout: proPayout && {
      sent: proPayout.status === "paid",
      amountCents: proPayout.status === "canceled" ? 0 : proPayout.amount_cents,
      reversedCents: proPayout.reversed_cents,
    },
  }, refund.amountCents);

  let reversedCents = 0;
  let reversalId: string | null = null;
  let note: string | null = null;
  if (plan.reverseCents > 0 && proPayout?.stripe_transfer_id) {
    try {
      reversalId = await stripe.reverseTransfer(proPayout.stripe_transfer_id, plan.reverseCents, `reprise-${refund.id}`, {
        refund_id: refund.id, transaction_id: transactionId,
      });
      reversedCents = plan.reverseCents;
    } catch (e) {
      // Solde du pro insuffisant, par exemple : le montant reste dû, à régler par l'administrateur.
      note = `Reprise sur le virement du professionnel impossible : ${e instanceof Error ? e.message : String(e)}`.slice(0, 500);
      deps.log?.("[remboursement] reprise impossible", { refund: refund.id, note });
    }
  }
  const debt = plan.professionalCents - reversedCents - plan.withholdCents;
  if (debt > 0 && !note) note = "Montant à récupérer auprès du professionnel (part ONG déjà versée à l’association).";
  await store.recordRefund({
    transactionId,
    stripeRefundId: refund.id,
    expectedRefundedBeforeCents: tx.refunded_cents,
    amountCents: plan.amountCents,
    platformCents: plan.platformCents,
    professionalCents: plan.professionalCents,
    reversedCents,
    withheldCents: plan.withholdCents,
    professionalDebtCents: debt,
    stripeTransferReversalId: reversalId,
    status: debt > 0 ? "needs_review" : "done",
    note,
  });
}

async function handleDispute(dispute: Obj, deps: Deps): Promise<EventOutcome> {
  const tx = await deps.store.findTransactionByPayment({
    chargeId: idOf(dispute.charge), paymentIntentId: idOf(dispute.payment_intent),
  });
  if (!tx) return "ignored";
  await deps.store.markDisputed(tx.id, {
    stripeDisputeId: str(dispute.id) ?? "",
    amountCents: typeof dispute.amount === "number" ? dispute.amount : 0,
    reason: str(dispute.reason),
  });
  return "handled";
}
