/**
 * Tests d'intégration du webhook Stripe (étape 5), avec une base et un Stripe simulés en mémoire.
 * Scénarios : paiement confirmé, webhook rejoué, ONG pas encore inscrite, coupure en plein virement,
 * remboursements (l'ONG garde sa part), litige, événements étrangers.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { processStripeEvent, reconcileCheckouts, recordPaidCheckoutSession, retryUnsentPayouts, WAITING_RECIPIENT, type Deps, type StripeEventLike } from "./processing";
import { FakeStore, FakeStripe } from "./testing/fakes";
import { CHECKOUT_522 } from "./testing/fixtures";

let store: FakeStore;
let stripe: FakeStripe;
let deps: Deps;
let n = 0;

function event(type: string, object: unknown, id = `evt_${++n}`): StripeEventLike {
  return { id, type, livemode: false, data: { object } };
}
const completed = (overrides: Record<string, unknown> = {}) => event("checkout.session.completed", {
  id: "cs_test_1", payment_status: "paid", payment_intent: "pi_1", metadata: { checkout_id: "chk_1" }, ...overrides,
});

beforeEach(() => {
  store = new FakeStore();
  stripe = new FakeStripe();
  deps = { store, stripe };
  store.checkouts.set("chk_1", { ...CHECKOUT_522 });
  store.recipients.set("pro_1", { stripeAccountId: "acct_pro", ready: true });
  store.recipients.set("org_1", { stripeAccountId: "acct_ong", ready: true });
  stripe.payments.set("pi_1", { status: "succeeded", amountReceivedCents: 52200, currency: "eur", chargeId: "ch_1", feeCents: 808 });
});

describe("paiement confirmé", () => {
  it("crée la transaction figée avec les frais réels et envoie les deux virements", async () => {
    expect(await processStripeEvent(completed(), deps)).toBe("handled");
    const [tx] = [...store.transactions.values()];
    expect(tx).toMatchObject({ gross_cents: 52200, stripe_fee_cents: 808, professional_net_cents: 45000, ngo_total_cents: 7000, platform_net_cents: -608 });
    expect(store.checkouts.get("chk_1")!.status).toBe("completed");
    expect(stripe.transfers.map((t) => [t.destination, t.amountCents, t.sourceChargeId, t.transferGroup])).toEqual([
      ["acct_pro", 45000, "ch_1", "paiement_chk_1"],
      ["acct_ong", 7000, "ch_1", "paiement_chk_1"],
    ]);
    expect(store.payouts.every((p) => p.status === "paid")).toBe(true);
  });

  it("webhook rejoué (même événement ou événement doublon) : une seule transaction, aucun double virement", async () => {
    const e = completed();
    await processStripeEvent(e, deps);
    expect(await processStripeEvent(e, deps)).toBe("already_processed");
    await processStripeEvent(event("checkout.session.async_payment_succeeded", e.data.object), deps);
    expect(store.transactions.size).toBe(1);
    expect(store.payouts).toHaveLength(2);
    expect(stripe.transfers).toHaveLength(2);
  });

  it("paiement différé pas encore payé : rien n'est enregistré", async () => {
    expect(await processStripeEvent(completed({ payment_status: "unpaid" }), deps)).toBe("ignored");
    expect(store.transactions.size).toBe(0);
  });

  it("frais Stripe pas encore connus : erreur pour que Stripe réessaie, puis succès", async () => {
    stripe.payments.get("pi_1")!.feeCents = null;
    const e = completed();
    await expect(processStripeEvent(e, deps)).rejects.toThrow(/Frais/);
    expect(store.transactions.size).toBe(0);
    stripe.payments.get("pi_1")!.feeCents = 808;
    expect(await processStripeEvent(e, deps)).toBe("handled");
  });

  it("montant payé différent du montant accepté : refusé, rien n'est versé", async () => {
    stripe.payments.get("pi_1")!.amountReceivedCents = 100;
    await expect(processStripeEvent(completed(), deps)).rejects.toThrow(/Montant payé/);
    expect(store.transactions.size).toBe(0);
    expect(stripe.transfers).toHaveLength(0);
  });

  it("paiement qui ne vient pas de la plateforme : ignoré", async () => {
    expect(await processStripeEvent(completed({ metadata: {} }), deps)).toBe("ignored");
  });

  it("session expirée : la tentative est close", async () => {
    await processStripeEvent(event("checkout.session.expired", { metadata: { checkout_id: "chk_1" } }), deps);
    expect(store.checkouts.get("chk_1")!.status).toBe("expired");
  });
});

describe("ONG pas encore inscrite chez Stripe", () => {
  beforeEach(() => store.recipients.set("org_1", { stripeAccountId: null, ready: false }));

  it("le pro est payé, la part de l'ONG attend sur la plateforme", async () => {
    expect(await processStripeEvent(completed(), deps)).toBe("handled");
    expect(stripe.transfers.map((t) => t.destination)).toEqual(["acct_pro"]);
    const ong = store.payouts.find((p) => p.recipient_type === "organization")!;
    expect(ong).toMatchObject({ status: "pending", last_error: WAITING_RECIPIENT, amount_cents: 7000 });
  });

  it("dès que l'ONG a terminé son inscription, sa part part (une seule fois)", async () => {
    await processStripeEvent(completed(), deps);
    store.recipients.set("org_1", { stripeAccountId: "acct_ong", ready: false });
    stripe.activeAccounts.add("acct_ong"); // inscription terminée chez Stripe, base pas encore à jour
    await processStripeEvent(event("account.updated", { id: "acct_ong", metadata: { owner_table: "organizations", owner_id: "org_1" } }), deps);
    await retryUnsentPayouts(deps, { organizationId: "org_1" });
    expect(stripe.transfers.filter((t) => t.destination === "acct_ong").map((t) => t.amountCents)).toEqual([7000]);
    expect(store.payouts.every((p) => p.status === "paid")).toBe(true);
  });
});

describe("pannes pendant les virements", () => {
  it("coupure juste après l'envoi chez Stripe : la reprise retrouve le virement au lieu d'en créer un second", async () => {
    store.failNextMarkSent = true;
    await expect(processStripeEvent(completed(), deps)).rejects.toThrow();
    // Le virement du pro est parti chez Stripe mais la base ne l'a pas noté. Simule la reprise après 10 min.
    const pro = store.payouts.find((p) => p.recipient_type === "professional")!;
    pro.status = "failed";
    await retryUnsentPayouts(deps);
    expect(stripe.transfers.filter((t) => t.destination === "acct_pro")).toHaveLength(1);
    expect(store.payouts.find((p) => p.recipient_type === "professional")!.status).toBe("paid");
  });

  it("virement refusé par Stripe : noté en échec, Stripe renverra l'événement, puis la relance réussit", async () => {
    stripe.failTransfersTo.add("acct_ong");
    await expect(processStripeEvent(completed(), deps)).rejects.toThrow(/organization/);
    const ong = store.payouts.find((p) => p.recipient_type === "organization")!;
    expect(ong.status).toBe("failed");
    stripe.failTransfersTo.clear();
    expect(await retryUnsentPayouts(deps)).toMatchObject({ sent: 1 });
    expect(stripe.transfers).toHaveLength(2);
  });

  it("un virement déjà réservé par un autre traitement n'est pas renvoyé", async () => {
    await processStripeEvent(completed(), deps);
    const p = store.payouts[0];
    expect(await store.claimPayout(p.id)).toBe(false);
  });
});

describe("remboursements (l'ONG garde sa part)", () => {
  const refunded = () => event("charge.refunded", { id: "ch_1", payment_intent: "pi_1", transfer_group: "paiement_chk_1" });

  beforeEach(async () => {
    await processStripeEvent(completed(), deps);
  });

  it("remboursement total : virement du pro repris, part ONG jamais reprise, reste dû par le pro", async () => {
    stripe.refundsByCharge.set("ch_1", [{ id: "re_1", amountCents: 52200, status: "succeeded" }]);
    await processStripeEvent(refunded(), deps);
    const [r] = store.refunds;
    expect(r).toMatchObject({ amountCents: 52200, platformCents: 200, reversedCents: 45000, professionalDebtCents: 7000, status: "needs_review" });
    expect(stripe.reversals.map((x) => x.amountCents)).toEqual([45000]);
    expect(stripe.transfers.find((t) => t.destination === "acct_ong")!.reversedCents).toBe(0);
    expect([...store.transactions.values()][0]).toMatchObject({ status: "refunded", refunded_cents: 52200 });
  });

  it("remboursements partiels successifs, événement rejoué : chaque remboursement compté une fois", async () => {
    stripe.refundsByCharge.set("ch_1", [{ id: "re_1", amountCents: 10000, status: "succeeded" }]);
    await processStripeEvent(refunded(), deps);
    stripe.refundsByCharge.set("ch_1", [
      { id: "re_1", amountCents: 10000, status: "succeeded" },
      { id: "re_2", amountCents: 5000, status: "succeeded" },
      { id: "re_3", amountCents: 999, status: "failed" },
    ]);
    const e = refunded();
    await processStripeEvent(e, deps);
    await processStripeEvent(e, deps);
    expect(store.refunds.map((r) => [r.stripeRefundId, r.reversedCents, r.status])).toEqual([["re_1", 10000, "done"], ["re_2", 5000, "done"]]);
    expect([...store.transactions.values()][0]).toMatchObject({ status: "partially_refunded", refunded_cents: 15000 });
  });

  it("reprise impossible chez Stripe (solde du pro insuffisant) : tout reste dû, à vérifier par l'administrateur", async () => {
    stripe.failReversals = true;
    stripe.refundsByCharge.set("ch_1", [{ id: "re_1", amountCents: 20000, status: "succeeded" }]);
    await processStripeEvent(refunded(), deps);
    expect(store.refunds[0]).toMatchObject({ reversedCents: 0, professionalDebtCents: 20000, status: "needs_review" });
    expect(store.refunds[0].note).toMatch(/Solde insuffisant/);
  });

  it("litige : la transaction est marquée contestée", async () => {
    await processStripeEvent(event("charge.dispute.created", { id: "dp_1", charge: "ch_1", amount: 52200, reason: "fraudulent" }), deps);
    expect([...store.transactions.values()][0].status).toBe("disputed");
    expect(store.disputes).toEqual([{ transactionId: "tx_1", stripeDisputeId: "dp_1" }]);
  });
});

describe("remboursement avant le virement du pro", () => {
  it("le virement non parti est réduit ou annulé au lieu d'être repris", async () => {
    store.recipients.set("pro_1", { stripeAccountId: "acct_pro", ready: false }); // compte du pro momentanément indisponible
    await processStripeEvent(completed(), deps);
    stripe.refundsByCharge.set("ch_1", [{ id: "re_1", amountCents: 52200, status: "succeeded" }]);
    await processStripeEvent(event("charge.refunded", { id: "ch_1" }), deps);
    expect(store.refunds[0]).toMatchObject({ withheldCents: 45000, reversedCents: 0, professionalDebtCents: 7000 });
    expect(store.payouts.find((p) => p.recipient_type === "professional")!.status).toBe("canceled");
    store.recipients.set("pro_1", { stripeAccountId: "acct_pro", ready: true });
    await retryUnsentPayouts(deps);
    expect(stripe.transfers.filter((t) => t.destination === "acct_pro")).toHaveLength(0);
  });
});

describe("événements étrangers", () => {
  it("un remboursement d'un paiement inconnu est ignoré", async () => {
    expect(await processStripeEvent(event("charge.refunded", { id: "ch_autre" }), deps)).toBe("ignored");
  });
  it("un remboursement reçu avant l'enregistrement de notre paiement fait réessayer Stripe", async () => {
    await expect(processStripeEvent(event("charge.refunded", { id: "ch_1", transfer_group: "paiement_chk_1" }), deps)).rejects.toThrow();
  });
  it("les autres types d'événements sont ignorés mais notés comme traités", async () => {
    const e = event("customer.created", {});
    expect(await processStripeEvent(e, deps)).toBe("ignored");
    expect(await processStripeEvent(e, deps)).toBe("already_processed");
  });
});

describe("filet de sécurité quand le webhook n'arrive pas", () => {
  const session = { id: "cs_chk_1", payment_status: "paid", payment_intent: "pi_1", metadata: { checkout_id: "chk_1" } };

  it("la page de remerciement enregistre le paiement, et le webhook arrivé ensuite ne double rien", async () => {
    expect(await recordPaidCheckoutSession(session, deps)).toBe("handled");
    expect(await recordPaidCheckoutSession(session, deps)).toBe("handled");
    await processStripeEvent(completed(), deps);
    expect(store.transactions.size).toBe(1);
    expect(stripe.transfers).toHaveLength(2);
  });

  it("la relance quotidienne rattrape un paiement payé sans transaction", async () => {
    stripe.sessions.set("cs_chk_1", session);
    expect(await reconcileCheckouts(deps)).toEqual({ recorded: 1, pending: 0, failed: 0 });
    expect(stripe.transfers.map((t) => t.amountCents)).toEqual([45000, 7000]);
    expect(await reconcileCheckouts(deps)).toEqual({ recorded: 0, pending: 0, failed: 0 });
  });

  it("une session non payée n'est pas enregistrée", async () => {
    stripe.sessions.set("cs_chk_1", { ...session, payment_status: "unpaid" });
    expect(await reconcileCheckouts(deps)).toEqual({ recorded: 0, pending: 1, failed: 0 });
    expect(store.transactions.size).toBe(0);
  });
});
