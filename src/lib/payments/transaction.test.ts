import { describe, expect, it } from "vitest";
import { buildFinalSplit, PaymentMismatchError, type FrozenCheckout } from "./transaction";
import { CHECKOUT_522 } from "./testing/fixtures";


describe("buildFinalSplit", () => {
  it("ajoute les frais Stripe réels à la charge de la plateforme sans toucher aux parts du pro et de l'ONG", () => {
    const s = buildFinalSplit(CHECKOUT_522, { amountCents: 52200, currency: "eur", stripeFeeCents: 808 });
    expect(s.professionalNetCents).toBe(45000);
    expect(s.ngoTotalCents).toBe(7000);
    expect(s.ngoShareCents).toBe(5000);
    expect(s.stripeFeeCents).toBe(808);
    expect(s.platformNetCents).toBe(200 - 808); // la plateforme paie les frais avec la contribution
    expect(s.ngoTotalCents + s.professionalNetCents + s.platformNetCents + s.stripeFeeCents).toBe(s.grossCents);
  });

  it("refuse un montant payé différent du montant accepté", () => {
    expect(() => buildFinalSplit(CHECKOUT_522, { amountCents: 52199, currency: "eur", stripeFeeCents: 0 }))
      .toThrow(PaymentMismatchError);
  });

  it("refuse une autre devise", () => {
    expect(() => buildFinalSplit(CHECKOUT_522, { amountCents: 52200, currency: "usd", stripeFeeCents: 0 }))
      .toThrow(PaymentMismatchError);
  });

  it("applique les réglages figés avec le paiement, pas les réglages actuels", () => {
    const withCommission: FrozenCheckout = { ...CHECKOUT_522, commission_bps: 300, professional_net_cents: 43500 };
    const s = buildFinalSplit(withCommission, { amountCents: 52200, currency: "eur", stripeFeeCents: 100 });
    expect(s.commissionCents).toBe(1500);
    expect(s.professionalNetCents).toBe(43500);
    expect(s.platformNetCents).toBe(1500 + 200 - 100);
  });

  it("refuse une tentative incohérente (part du pro modifiée)", () => {
    expect(() => buildFinalSplit({ ...CHECKOUT_522, professional_net_cents: 45001 }, { amountCents: 52200, currency: "eur", stripeFeeCents: 0 }))
      .toThrow(PaymentMismatchError);
  });
});
