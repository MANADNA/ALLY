import { describe, expect, it } from "vitest";
import { planRefund, RefundError } from "./refund";

// 522 € : pro 450 €, ONG 70 €, contribution 2 €.
const base = { grossCents: 52200, platformTipCents: 200, refundedBeforeCents: 0 };
const sent = { sent: true, amountCents: 45000, reversedCents: 0 };

describe("planRefund (l'ONG garde sa part, le pro rembourse)", () => {
  it("remboursement total : tout le virement du pro est repris, la part ONG reste due par le pro", () => {
    const p = planRefund({ ...base, professionalPayout: sent }, 52200);
    expect(p).toEqual({ amountCents: 52200, platformCents: 200, professionalCents: 52000, reverseCents: 45000, withholdCents: 0, professionalDebtCents: 7000 });
  });

  it("remboursement partiel : repris sur le virement du pro, rien pour la plateforme", () => {
    const p = planRefund({ ...base, professionalPayout: sent }, 10000);
    expect(p).toMatchObject({ platformCents: 0, professionalCents: 10000, reverseCents: 10000, professionalDebtCents: 0 });
  });

  it("le dernier remboursement rend la contribution volontaire", () => {
    const p = planRefund({ ...base, refundedBeforeCents: 52000, professionalPayout: { ...sent, reversedCents: 45000 } }, 200);
    expect(p).toMatchObject({ platformCents: 200, professionalCents: 0, reverseCents: 0, professionalDebtCents: 0 });
  });

  it("virement du pro pas encore parti : le montant est retenu", () => {
    const p = planRefund({ ...base, professionalPayout: { sent: false, amountCents: 45000, reversedCents: 0 } }, 52200);
    expect(p).toMatchObject({ reverseCents: 0, withholdCents: 45000, professionalDebtCents: 7000 });
  });

  it("chaque centime est attribué une fois", () => {
    for (const amount of [1, 199, 200, 7000, 45001, 52000, 52200]) {
      const p = planRefund({ ...base, professionalPayout: sent }, amount);
      expect(p.platformCents + p.professionalCents).toBe(amount);
      expect(p.reverseCents + p.withholdCents + p.professionalDebtCents).toBe(p.professionalCents);
    }
  });

  it("refuse de rembourser plus que le montant payé", () => {
    expect(() => planRefund({ ...base, refundedBeforeCents: 52000, professionalPayout: sent }, 201)).toThrow(RefundError);
    expect(() => planRefund({ ...base, professionalPayout: sent }, 0)).toThrow(RefundError);
    expect(() => planRefund({ ...base, professionalPayout: sent }, 10.5)).toThrow(RefundError);
  });
});
