import { describe, expect, it } from "vitest";
import {
  centsToCsvAmount, computeTotals, groupContributions, mergeContributions, monthlySeries, receiptEligibleCents, toCsv, weeklySeries,
  type Contribution,
} from "./aggregate";

function c(over: Partial<Contribution>): Contribution {
  return {
    id: "x", source: "checkout", checkoutSessionRef: null, createdAt: "2026-12-10T10:00:00Z", status: "confirmed",
    grossCents: 10_000, priceCents: 9_000, ngoTotalCents: 1_500, freeDonationCents: 500, professionalContributionCents: 0,
    platformTipCents: 500, organizationId: "o1", organizationName: "Asso 1", organizationSlug: "asso-1",
    organizationTaxReceipt: "unknown", professionalId: "p1", professionalName: "Marie", professionalKind: "artist",
    encashmentId: "e1", encashmentTitle: "Tableau", donorKey: null, ...over,
  };
}

describe("mergeContributions", () => {
  it("ne compte jamais deux fois une vente qui a sa transaction", () => {
    const t = c({ id: "t1", source: "transaction", checkoutSessionRef: "cs_1", status: "succeeded" });
    const ck = c({ id: "k1", checkoutSessionRef: "cs_1" });
    const other = c({ id: "k2", checkoutSessionRef: "cs_2", createdAt: "2026-12-11T10:00:00Z" });
    const merged = mergeContributions([t], [ck, other]);
    expect(merged.map((m) => m.id)).toEqual(["k2", "t1"]);
  });
});

describe("computeTotals", () => {
  it("additionne les centimes figés et compte les contributeurs distincts", () => {
    const list = [
      c({ id: "a", donorKey: "u1" }), c({ id: "b", donorKey: "u1", organizationId: "o2" }), c({ id: "c", donorKey: null }),
    ];
    expect(computeTotals(list)).toEqual({
      count: 3, grossCents: 30_000, ngoTotalCents: 4_500, freeDonationCents: 1_500, contributors: 2, organizations: 2, professionals: 1,
    });
  });
  it("liste vide : tout à zéro", () => {
    expect(computeTotals([]).ngoTotalCents).toBe(0);
  });
});

describe("groupContributions", () => {
  it("regroupe par artiste et trie par montant reversé", () => {
    const list = [c({ id: "a" }), c({ id: "b", professionalId: "p2", professionalName: "Jean", ngoTotalCents: 9_000 }), c({ id: "d" })];
    const g = groupContributions(list, "professional");
    expect(g.map((x) => [x.label, x.count, x.ngoTotalCents])).toEqual([["Jean", 1, 9_000], ["Marie", 2, 3_000]]);
  });
});

describe("monthlySeries", () => {
  it("place chaque paiement dans son mois (heure de Paris) sur la période", () => {
    const list = [
      c({ id: "a", createdAt: "2026-12-01T10:00:00Z" }),
      c({ id: "b", createdAt: "2026-11-30T23:30:00Z" }), // déjà le 1er décembre à Paris
      c({ id: "d", createdAt: "2026-10-15T10:00:00Z" }),
      c({ id: "e", createdAt: "2025-01-15T10:00:00Z" }), // hors période
    ];
    const s = monthlySeries(list, 3, new Date("2026-12-20T07:00:00Z"));
    expect(s).toEqual([
      { key: "2026-10", label: "oct.", cents: 1_500 },
      { key: "2026-11", label: "nov.", cents: 0 },
      { key: "2026-12", label: "déc.", cents: 3_000 },
    ]);
  });
  it("traverse le changement d'année", () => {
    expect(monthlySeries([], 2, new Date("2027-01-05T12:00:00Z")).map((p) => p.key)).toEqual(["2026-12", "2027-01"]);
  });
});

describe("weeklySeries", () => {
  it("regroupe par semaine du lundi au dimanche, heure de Paris", () => {
    const list = [
      c({ id: "a", createdAt: "2026-12-21T10:00:00Z" }), // lundi 21 décembre
      c({ id: "b", createdAt: "2026-12-20T23:30:00Z" }), // dimanche 20 à 23 h 30 UTC = lundi 21 à Paris
      c({ id: "d", createdAt: "2026-12-20T22:30:00Z" }), // dimanche 20 à 23 h 30 à Paris
      c({ id: "e", createdAt: "2026-11-01T10:00:00Z" }), // hors période
    ];
    const s = weeklySeries(list, 3, new Date("2026-12-23T12:00:00Z"));
    expect(s).toEqual([
      { key: "2026-12-07", label: "7 déc.", cents: 0 },
      { key: "2026-12-14", label: "14 déc.", cents: 1_500 },
      { key: "2026-12-21", label: "21 déc.", cents: 3_000 },
    ]);
  });
  it("traverse le changement d'année", () => {
    expect(weeklySeries([], 2, new Date("2027-01-03T12:00:00Z")).map((p) => p.key)).toEqual(["2026-12-21", "2026-12-28"]);
  });
});

describe("reçus", () => {
  it("seul le don libre vers une ONG habilitée ouvre droit à un reçu", () => {
    expect(receiptEligibleCents(c({ organizationTaxReceipt: "eligible" }))).toBe(500);
    expect(receiptEligibleCents(c({ organizationTaxReceipt: "unknown" }))).toBe(0);
    expect(receiptEligibleCents(c({ organizationTaxReceipt: "eligible", status: "refunded" }))).toBe(0);
  });
});

describe("export CSV", () => {
  it("formate les centimes sans virgule flottante", () => {
    expect(centsToCsvAmount(0)).toBe("0,00");
    expect(centsToCsvAmount(5)).toBe("0,05");
    expect(centsToCsvAmount(123_456)).toBe("1234,56");
    expect(centsToCsvAmount(-250)).toBe("-2,50");
  });
  it("échappe les séparateurs et neutralise les formules", () => {
    const csv = toCsv(["a", "b"], [["x;y", "=SOMME(A1)"], ["-2,50", 'dit "oui"']]);
    expect(csv.startsWith("\uFEFFa;b\r\n")).toBe(true);
    expect(csv).toContain('"x;y";\'=SOMME(A1)');
    expect(csv).toContain('-2,50;"dit ""oui"""');
  });
});
