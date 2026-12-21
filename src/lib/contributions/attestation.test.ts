import { describe, expect, it } from "vitest";
import type { Contribution } from "./aggregate";
import { attestationSummary, formatDay, parsePeriod } from "./attestation";

function c(over: Partial<Contribution>): Contribution {
  return {
    id: "x", source: "transaction", checkoutSessionRef: null, createdAt: "2026-06-10T10:00:00Z", status: "succeeded",
    grossCents: 10_000, priceCents: 9_000, ngoTotalCents: 1_500, freeDonationCents: 500, professionalContributionCents: 0,
    platformTipCents: 500, organizationId: "o1", organizationName: "Asso", organizationSlug: "asso",
    organizationTaxReceipt: "unknown", professionalId: "p1", professionalName: "Marie", professionalKind: "artist",
    encashmentId: "e1", encashmentTitle: "Tableau", donorKey: null, ...over,
  };
}

const NOW = new Date("2026-12-21T10:00:00Z");

describe("parsePeriod", () => {
  it("par défaut : l’année en cours jusqu’à aujourd’hui", () => expect(parsePeriod({}, NOW)).toEqual({ from: "2026-01-01", to: "2026-12-21" }));
  it("raccourcis", () => {
    expect(parsePeriod({ periode: "annee-derniere" }, NOW)).toEqual({ from: "2025-01-01", to: "2025-12-31" });
    expect(parsePeriod({ periode: "mois-dernier" }, NOW)).toEqual({ from: "2026-11-01", to: "2026-11-30" });
    expect(parsePeriod({ periode: "mois-dernier" }, new Date("2026-01-15T10:00:00Z"))).toEqual({ from: "2025-12-01", to: "2025-12-31" });
  });
  it("remet dans l’ordre et ignore une date invalide", () => {
    expect(parsePeriod({ du: "2026-05-01", au: "2026-02-01" }, NOW)).toEqual({ from: "2026-02-01", to: "2026-05-01" });
    expect(parsePeriod({ du: "n’importe quoi" }, NOW).from).toBe("2026-01-01");
  });
});

describe("attestationSummary", () => {
  it("additionne la période (heure de Paris) et distingue dons des clients et part des vendeurs", () => {
    const list = [
      c({ id: "a" }),
      c({ id: "b", professionalId: "p2", professionalName: "Boutique", ngoTotalCents: 3_000, freeDonationCents: 0 }),
      c({ id: "minuit", createdAt: "2025-12-31T23:30:00Z" }), // 1er janv. 2026, 0 h 30 à Paris
      c({ id: "avant", createdAt: "2025-12-31T10:00:00Z" }),
    ];
    const s = attestationSummary(list, { from: "2026-01-01", to: "2026-12-31" });
    expect(s.count).toBe(3);
    expect(s.ngoTotalCents).toBe(6_000);
    expect(s.freeDonationCents).toBe(1_000);
    expect(s.sellersCents).toBe(5_000);
    expect(s.byProfessional.map((g) => g.label)).toEqual(["Boutique", "Marie"]);
  });
  it("exclut un paiement remboursé sans part pour l’association", () => {
    expect(attestationSummary([c({ status: "refunded", ngoTotalCents: 0, freeDonationCents: 0 })], { from: "2026-01-01", to: "2026-12-31" }).count).toBe(0);
  });
});

it("formatDay", () => expect(formatDay("2026-03-05")).toBe("5 mars 2026"));
