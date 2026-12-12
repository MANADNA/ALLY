import { describe, expect, it } from "vitest";
import { amountSchema, donationPresetsCents, parseEncashmentForm } from "./schema";

const ORG = "11111111-1111-4111-8111-111111111111";
const ORG2 = "22222222-2222-4222-8222-222222222222";

function form(values: Record<string, string | string[]>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(values)) for (const x of [v].flat()) f.append(k, x);
  return f;
}

const product = {
  kind: "product", title: "Horizon Bleu", description: "", price: "1 000", organizationId: ORG,
  ngoShare: "25", contribution: "", cause: "Protection des océans", message: "", allowCustomerChoice: "on",
};

describe("parseEncashmentForm", () => {
  it("œuvre à 1 000 € avec 25 % pour l'ONG", () => {
    const r = parseEncashmentForm(form(product));
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.priceCents).toBe(100000);
    expect(r.data.ngoShareBps).toBe(2500);
    expect(r.data.contributionCents).toBe(0);
    expect(r.data.allowCustomerChoice).toBe(true);
  });
  it("encaissement libre : pas de prix, contribution du commerçant", () => {
    const r = parseEncashmentForm(form({ ...product, kind: "free_amount", price: "", contribution: "2", ngoShare: "10" }));
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.priceCents).toBeNull();
    expect(r.data.contributionCents).toBe(200);
  });
  it("refuse un produit sans prix ou à 0", () => {
    expect(parseEncashmentForm(form({ ...product, price: "" })).success).toBe(false);
    expect(parseEncashmentForm(form({ ...product, price: "0" })).success).toBe(false);
  });
  it("refuse un pourcentage au-delà de 100 %", () => {
    expect(parseEncashmentForm(form({ ...product, ngoShare: "120" })).success).toBe(false);
  });
  it("dédoublonne les suggestions et en limite le nombre", () => {
    const r = parseEncashmentForm(form({ ...product, suggestedOrganizationIds: [ORG2, ORG2, ORG] }));
    expect(r.success && r.data.suggestedOrganizationIds).toEqual([ORG2, ORG]);
    const many = Array.from({ length: 6 }, (_, i) => `3333333${i}-3333-4333-8333-333333333333`);
    expect(parseEncashmentForm(form({ ...product, suggestedOrganizationIds: many })).success).toBe(false);
  });
});

describe("amountSchema et dons rapides", () => {
  it("montant saisi en magasin", () => {
    expect(amountSchema.parse("40")).toBe(4000);
    expect(amountSchema.safeParse("0").success).toBe(false);
  });
  it("+1/+2/+3 € en magasin, +5/+10/+20 € en ligne", () => {
    expect(donationPresetsCents("free_amount")).toEqual([100, 200, 300]);
    expect(donationPresetsCents("product")).toEqual([500, 1000, 2000]);
  });
});
