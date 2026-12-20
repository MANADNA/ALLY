import { describe, expect, it } from "vitest";
import { buildEmbedSnippet } from "./embed";
import {
  centsToCsv, dailySeries, filterByPeriod, mergeSales, parisDay, parseSaleKey, salesToCsv, summarize,
  totalsByOrganization, type CheckoutRow, type TransactionRow,
} from "./sales";

const ORG_A = "aaaaaaaa-0000-0000-0000-000000000001";
const ORG_B = "bbbbbbbb-0000-0000-0000-000000000002";

function tx(over: Partial<TransactionRow> = {}): TransactionRow {
  return {
    id: "11111111-1111-1111-1111-111111111111", status: "succeeded", created_at: "2026-12-18T10:00:00Z", succeeded_at: null,
    stripe_checkout_session_id: "cs_1", gross_cents: 10_200, price_cents: 10_000, ngo_share_bps: 1000,
    free_donation_cents: 0, professional_contribution_cents: 0, ngo_total_cents: 1000, platform_tip_cents: 200,
    professional_net_cents: 9000, organization_id: ORG_A, encashment: { title: "Toile" }, organization: { name: "[EXEMPLE] Asso A" },
    ...over,
  };
}

function cs(over: Partial<CheckoutRow> = {}): CheckoutRow {
  return {
    id: "22222222-2222-2222-2222-222222222222", created_at: "2026-12-19T09:00:00Z", completed_at: "2026-12-19T09:01:00Z",
    stripe_checkout_session_id: "cs_2", gross_cents: 52_200, price_cents: 50_000, ngo_share_bps: 1000,
    free_donation_cents: 2000, professional_contribution_cents: 0, ngo_total_cents: 7000, platform_tip_cents: 200,
    professional_net_cents: 45_000, organization_id: ORG_B, encashment: { title: "Sculpture" }, organization: { name: "[EXEMPLE] Asso B" },
    ...over,
  };
}

describe("mergeSales", () => {
  it("garde la transaction et ignore la session qu'elle couvre", () => {
    const sales = mergeSales([tx()], [cs({ stripe_checkout_session_id: "cs_1" }), cs()]);
    expect(sales.map((s) => s.key)).toEqual(["c-22222222-2222-2222-2222-222222222222", "t-11111111-1111-1111-1111-111111111111"]);
    expect(sales[0].status).toBe("confirming");
  });

  it("trie de la plus récente à la plus ancienne", () => {
    const sales = mergeSales([tx({ succeeded_at: "2026-12-20T08:00:00Z" })], [cs()]);
    expect(sales[0].key.startsWith("t-")).toBe(true);
  });
});

describe("summarize", () => {
  it("additionne seulement les ventes payées, en centimes entiers", () => {
    const sales = mergeSales([tx(), tx({ id: "33333333-3333-3333-3333-333333333333", status: "refunded", stripe_checkout_session_id: "cs_3" })], [cs()]);
    expect(summarize(sales)).toEqual({
      count: 2, revenueCents: 60_000, ngoTotalCents: 8000, professionalNetCents: 54_000, freeDonationCents: 2000, associations: 2,
    });
  });

  it("renvoie zéro sans vente", () => {
    expect(summarize([]).count).toBe(0);
    expect(summarize([]).revenueCents).toBe(0);
  });
});

describe("dailySeries", () => {
  it("compte les jours à l'heure de Paris et remplit les jours vides", () => {
    // 23h30 à Paris le 18 = 22h30 UTC : reste le 18.
    const sales = mergeSales([tx({ created_at: "2026-12-18T22:30:00Z" })], []);
    const series = dailySeries(sales, 3, new Date("2026-12-20T12:00:00Z"));
    expect(series.map((p) => p.day)).toEqual(["2026-12-18", "2026-12-19", "2026-12-20"]);
    expect(series[0]).toEqual({ day: "2026-12-18", revenueCents: 10_000, ngoCents: 1000 });
    expect(series[2].revenueCents).toBe(0);
  });

  it("bascule au lendemain après minuit à Paris", () => {
    expect(parisDay("2026-12-18T23:30:00Z")).toBe("2026-12-19");
  });
});

describe("totalsByOrganization", () => {
  it("regroupe par association, la plus aidée en premier", () => {
    const totals = totalsByOrganization(mergeSales([tx(), tx({ id: "44444444-4444-4444-4444-444444444444", stripe_checkout_session_id: "cs_4" })], [cs()]));
    expect(totals.map((t) => [t.organizationName, t.sales, t.ngoTotalCents])).toEqual([
      ["[EXEMPLE] Asso B", 1, 7000], ["[EXEMPLE] Asso A", 2, 2000],
    ]);
  });
});

describe("filterByPeriod", () => {
  it("garde les ventes des 7 derniers jours", () => {
    const sales = mergeSales([tx({ created_at: "2026-11-01T10:00:00Z" })], [cs()]);
    expect(filterByPeriod(sales, "7j", new Date("2026-12-20T12:00:00Z"))).toHaveLength(1);
    expect(filterByPeriod(sales, "tout")).toHaveLength(2);
  });
});

describe("export CSV", () => {
  it("formate les centimes sans virgule flottante", () => {
    expect(centsToCsv(0)).toBe("0,00");
    expect(centsToCsv(5)).toBe("0,05");
    expect(centsToCsv(123_456)).toBe("1234,56");
    expect(centsToCsv(-250)).toBe("-2,50");
  });

  it("produit un fichier lisible par Excel (BOM, « ; ») et neutralise les formules", () => {
    const csv = salesToCsv(mergeSales([tx({ encashment: { title: "=HYPERLINK(\"x\")" } })], []));
    expect(csv.startsWith("\uFEFFDate;Référence;")).toBe(true);
    const line = csv.split("\r\n")[1];
    expect(line).toContain("\"'=HYPERLINK(\"\"x\"\")\"");
    expect(line).toContain(";102,00;100,00;10;0,00;0,00;10,00;2,00;90,00");
  });
});

describe("parseSaleKey", () => {
  it("accepte les deux sources et refuse le reste", () => {
    expect(parseSaleKey("t-11111111-1111-1111-1111-111111111111")).toEqual({ table: "transactions", id: "11111111-1111-1111-1111-111111111111" });
    expect(parseSaleKey("c-22222222-2222-2222-2222-222222222222")?.table).toBe("checkout_sessions");
    expect(parseSaleKey("x-1")).toBeNull();
    expect(parseSaleKey("t-1'; drop table")).toBeNull();
  });
});

describe("bouton à intégrer", () => {
  it("échappe le texte et refuse une adresse douteuse", () => {
    const html = buildEmbedSnippet({ url: "https://natisse.com/payer/abc", label: "Payer <b>& soutenir</b>" });
    expect(html).toContain('href="https://natisse.com/payer/abc"');
    expect(html).toContain("Payer &lt;b&gt;&amp; soutenir&lt;/b&gt;");
    expect(() => buildEmbedSnippet({ url: "javascript:alert(1)", label: "x" })).toThrow();
  });
});

describe("paramètres", async () => {
  const { commitmentSchema, profileSchema } = await import("./settings");
  it("convertit l'engagement en entiers (bps, centimes)", () => {
    const r = commitmentSchema.parse({ organizationId: "", ngoShareBps: "12,5", contributionCents: "1,50", causeMessage: " Enfance " });
    expect(r).toEqual({ organizationId: "", ngoShareBps: 1250, contributionCents: 150, causeMessage: "Enfance" });
    expect(commitmentSchema.safeParse({ organizationId: "", ngoShareBps: "120", contributionCents: "", causeMessage: "" }).success).toBe(false);
  });
  it("vérifie le SIRET", () => {
    expect(profileSchema.parse({ publicName: "Atelier", legalName: "", siret: "123 456 789 00012" }).siret).toBe("12345678900012");
    expect(profileSchema.safeParse({ publicName: "Atelier", legalName: "", siret: "123" }).success).toBe(false);
  });
});
