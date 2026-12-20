import "server-only";
import type Stripe from "stripe";
import { refreshConnectStatus } from "@/lib/stripe/connect";
import { canReceiveTransfers } from "@/lib/stripe/mode";
import type { StripeGateway } from "./processing";

/** Opérations Stripe utilisées par les traitements de paiement. */
export function createStripeGateway(stripe: Stripe): StripeGateway {
  return {
    async getPayment(paymentIntentId) {
      const pi = await stripe.paymentIntents.retrieve(paymentIntentId, { expand: ["latest_charge.balance_transaction"] });
      const charge = typeof pi.latest_charge === "object" ? pi.latest_charge : null;
      const bt = charge && typeof charge.balance_transaction === "object" ? charge.balance_transaction : null;
      let feeCents: number | null = null;
      if (bt) {
        if (bt.currency !== pi.currency) throw new Error(`Frais Stripe dans une autre devise (${bt.currency}) que le paiement (${pi.currency})`);
        feeCents = bt.fee;
      }
      return {
        status: pi.status,
        amountReceivedCents: pi.amount_received,
        currency: pi.currency,
        chargeId: charge?.id ?? (typeof pi.latest_charge === "string" ? pi.latest_charge : null),
        feeCents,
      };
    },
    async getCheckoutSession(sessionId) {
      return stripe.checkout.sessions.retrieve(sessionId);
    },
    async findTransfer(transferGroup, payoutId) {
      const list = await stripe.transfers.list({ transfer_group: transferGroup, limit: 100 });
      return list.data.find((t) => t.metadata?.payout_id === payoutId)?.id ?? null;
    },
    async createTransfer(r) {
      const transfer = await stripe.transfers.create({
        amount: r.amountCents,
        currency: r.currency,
        destination: r.destination,
        transfer_group: r.transferGroup,
        // Lié au paiement : le virement part même si le solde de la plateforme n'est pas encore disponible.
        source_transaction: r.sourceChargeId ?? undefined,
        metadata: { payout_id: r.payoutId, transaction_id: r.transactionId },
      }, { idempotencyKey: r.idempotencyKey });
      return transfer.id;
    },
    async listRefunds(chargeId) {
      const list = await stripe.refunds.list({ charge: chargeId, limit: 100 });
      return list.data.map((r) => ({ id: r.id, amountCents: r.amount, status: r.status ?? "" }));
    },
    async reverseTransfer(transferId, amountCents, idempotencyKey, metadata) {
      const reversal = await stripe.transfers.createReversal(transferId, { amount: amountCents, metadata }, { idempotencyKey });
      return reversal.id;
    },
    async refreshRecipient(recipient) {
      if (!recipient.stripeAccountId) return false;
      const status = await refreshConnectStatus({ table: recipient.table, id: recipient.ownerId }, recipient.stripeAccountId);
      return status ? canReceiveTransfers(status) : false;
    },
  };
}
