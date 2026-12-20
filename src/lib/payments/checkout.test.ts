import { describe, expect, it } from "vitest";
import { checkoutChoiceSchema, isMissingColumnError, planCheckout, settingsMatchDatabaseDefaults, type CheckoutContext } from "./checkout";

const ORG = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const ctx: CheckoutContext = {
  professionalKind: "artist", title: "[EXEMPLE] Tableau", priceCents: 45_000, ngoShareBps: 5000, contributionCents: 10_000,
  allowedOrganizations: [{ id: ORG, name: "[EXEMPLE] Asso" }],
};

describe("planCheckout", () => {
  it("recalcule la répartition à partir des données serveur", () => {
    const plan = planCheckout(ctx, { organizationId: ORG, freeDonationCents: 500, platformTipCents: 100, donorEmail: "" }, "APP");
    expect(plan.ok).toBe(true);
    if (!plan.ok) return;
    expect(plan.split.grossCents).toBe(45_600);
    expect(plan.split.ngoTotalCents).toBe(22_500 + 10_000 + 500);
    expect(plan.split.professionalNetCents).toBe(45_000 - 22_500 - 10_000);
    expect(plan.lines.map((l) => l.amountCents)).toEqual([45_000, 500, 100]);
    expect(plan.lines.reduce((s, l) => s + l.amountCents, 0)).toBe(plan.split.grossCents);
  });
  it("n'ajoute pas de ligne pour un don ou une contribution à zéro", () => {
    const plan = planCheckout(ctx, { organizationId: ORG, freeDonationCents: 0, platformTipCents: 0, donorEmail: "" }, "APP");
    expect(plan.ok && plan.lines).toHaveLength(1);
  });
  it("refuse une association non proposée par le vendeur", () => {
    const plan = planCheckout(ctx, { organizationId: OTHER, freeDonationCents: 0, platformTipCents: 0, donorEmail: "" }, "APP");
    expect(plan.ok).toBe(false);
  });
  it("refuse une contribution qui dépasse la part du vendeur", () => {
    const plan = planCheckout({ ...ctx, contributionCents: 30_000 }, { organizationId: ORG, freeDonationCents: 0, platformTipCents: 0, donorEmail: "" }, "APP");
    expect(plan.ok).toBe(false);
  });
});

describe("checkoutChoiceSchema", () => {
  const base = { organizationId: ORG, freeDonationCents: "500", platformTipCents: "0", donorEmail: "" };
  it("accepte des choix valides", () => expect(checkoutChoiceSchema.safeParse(base).success).toBe(true));
  it("refuse montants négatifs, décimaux ou démesurés", () => {
    for (const v of ["-1", "1.5", "1000001"]) expect(checkoutChoiceSchema.safeParse({ ...base, freeDonationCents: v }).success).toBe(false);
    expect(checkoutChoiceSchema.safeParse({ ...base, platformTipCents: "10001" }).success).toBe(false);
  });
  it("refuse un e-mail invalide", () => expect(checkoutChoiceSchema.safeParse({ ...base, donorEmail: "x@" }).success).toBe(false));
});

describe("compatibilité avant la migration de l'étape 5", () => {
  it("reconnaît une colonne absente", () => {
    expect(isMissingColumnError("PGRST204")).toBe(true);
    expect(isMissingColumnError("42703")).toBe(true);
    expect(isMissingColumnError("23505")).toBe(false);
  });
  it("n'enregistre sans les réglages que s'ils valent les valeurs par défaut de la base", () => {
    expect(settingsMatchDatabaseDefaults({ commission_bps: 0, contribution_mode: "deducted_from_professional", stripe_fee_bearer: "platform" })).toBe(true);
    expect(settingsMatchDatabaseDefaults({ commission_bps: 300, contribution_mode: "deducted_from_professional", stripe_fee_bearer: "platform" })).toBe(false);
  });
});
