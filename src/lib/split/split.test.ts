import { describe, expect, it } from "vitest";
import { applyBps, computeSplit, SplitError, type SplitPolicy } from "./index";
import { DEFAULT_SPLIT_POLICY } from "./config";

describe("applyBps", () => {
  it("calcule un pourcentage exact", () => {
    expect(applyBps(15000, 3000)).toBe(4500);
    expect(applyBps(15000, 300)).toBe(450);
  });
  it("arrondit au demi supérieur", () => {
    expect(applyBps(50, 300)).toBe(2); // 1,5 -> 2
    expect(applyBps(49, 300)).toBe(1); // 1,47 -> 1
    expect(applyBps(1, 5000)).toBe(1); // 0,5 -> 1
  });
  it("refuse les décimales et les taux hors bornes", () => {
    expect(() => applyBps(10.5, 300)).toThrow(SplitError);
    expect(() => applyBps(100, 10001)).toThrow(SplitError);
    expect(() => applyBps(-1, 300)).toThrow(SplitError);
  });
});

const COMMISSION_3 = { ...DEFAULT_SPLIT_POLICY, commissionBpsByType: { artist: 300, merchant: 300 } };

describe("computeSplit : exemples de la spécification (ancienne règle à 3 %)", () => {
  it("Exemple 1 : artiste, 150 €, 30 % ONG, don libre 5 €", () => {
    const r = computeSplit({ professionalType: "artist", priceCents: 15000, ngoShareBps: 3000, freeDonationCents: 500 }, COMMISSION_3);
    expect(r.grossCents).toBe(15500);
    expect(r.ngoShareCents).toBe(4500);
    expect(r.ngoTotalCents).toBe(5000);
    expect(r.commissionCents).toBe(450);
    expect(r.professionalNetCents).toBe(10050);
  });

  it("Exemple 2 : commerçant, 40 €, 10 % ONG, contribution 2 € prélevée sur sa part", () => {
    const r = computeSplit({
      professionalType: "merchant",
      priceCents: 4000,
      ngoShareBps: 1000,
      professionalContributionCents: 200,
    }, COMMISSION_3);
    expect(r.grossCents).toBe(4000);
    expect(r.ngoShareCents).toBe(400);
    expect(r.ngoTotalCents).toBe(600);
    expect(r.commissionCents).toBe(120);
    expect(r.professionalNetCents).toBe(3280);
  });

  it("Exemple 2 variante : contribution ajoutée au prix", () => {
    const policy: SplitPolicy = { ...COMMISSION_3, contributionMode: "added_to_price" };
    const r = computeSplit(
      { professionalType: "merchant", priceCents: 4000, ngoShareBps: 1000, professionalContributionCents: 200 },
      policy,
    );
    expect(r.grossCents).toBe(4200);
    expect(r.ngoTotalCents).toBe(600);
    expect(r.professionalNetCents).toBe(3480);
  });
});

describe("computeSplit : frais Stripe", () => {
  const base = { professionalType: "artist" as const, priceCents: 15000, ngoShareBps: 3000, stripeFeeCents: 250 };

  it("frais à la charge du professionnel", () => {
    const r = computeSplit(base, { ...COMMISSION_3, stripeFeeBearer: "professional" });
    expect(r.professionalNetCents).toBe(10050 - 250);
    expect(r.platformNetCents).toBe(450);
  });

  it("frais à la charge de la plateforme", () => {
    const r = computeSplit(base, { ...COMMISSION_3, stripeFeeBearer: "platform" });
    expect(r.professionalNetCents).toBe(10050);
    expect(r.platformNetCents).toBe(200);
  });

  it("la plateforme peut être déficitaire sur une petite vente si elle paie les frais", () => {
    const r = computeSplit(
      { professionalType: "merchant", priceCents: 500, ngoShareBps: 1000, stripeFeeCents: 33 },
      { ...COMMISSION_3, stripeFeeBearer: "platform" },
    );
    expect(r.commissionCents).toBe(15);
    expect(r.platformNetCents).toBe(-18);
  });
});

describe("computeSplit : garde-fous", () => {
  it("refuse une part professionnelle négative", () => {
    expect(() =>
      computeSplit({ professionalType: "artist", priceCents: 1000, ngoShareBps: 9800, professionalContributionCents: 100 }),
    ).toThrow(/négative/);
  });
  it("accepte 100 % à l'ONG (le pro ne garde rien)", () => {
    const r = computeSplit({ professionalType: "artist", priceCents: 1000, ngoShareBps: 10000 });
    expect(r.professionalNetCents).toBe(0);
  });
  it("refuse un prix nul, négatif ou décimal", () => {
    expect(() => computeSplit({ professionalType: "artist", priceCents: 0, ngoShareBps: 1000 })).toThrow(SplitError);
    expect(() => computeSplit({ professionalType: "artist", priceCents: -100, ngoShareBps: 1000 })).toThrow(SplitError);
    expect(() => computeSplit({ professionalType: "artist", priceCents: 99.9, ngoShareBps: 1000 })).toThrow(SplitError);
  });
  it("refuse un pourcentage décimal ou supérieur à 100 %", () => {
    expect(() => computeSplit({ professionalType: "artist", priceCents: 1000, ngoShareBps: 10.5 })).toThrow(SplitError);
    expect(() => computeSplit({ professionalType: "artist", priceCents: 1000, ngoShareBps: 10001 })).toThrow(SplitError);
  });
  it("copie les taux appliqués dans le résultat", () => {
    const r = computeSplit({ professionalType: "artist", priceCents: 1000, ngoShareBps: 2500 });
    expect(r.commissionBps).toBe(0);
    expect(r.ngoShareBps).toBe(2500);
    expect(r.contributionMode).toBe("deducted_from_professional");
  });
  it("refuse une contribution volontaire négative ou décimale", () => {
    expect(() => computeSplit({ professionalType: "artist", priceCents: 1000, ngoShareBps: 0, platformTipCents: -1 })).toThrow(SplitError);
    expect(() => computeSplit({ professionalType: "artist", priceCents: 1000, ngoShareBps: 0, platformTipCents: 0.5 })).toThrow(SplitError);
  });
  it("le résultat ne dépend pas des réglages modifiés ensuite", () => {
    const policy: SplitPolicy = { ...DEFAULT_SPLIT_POLICY, commissionBpsByType: { artist: 300, merchant: 300 } };
    const r = computeSplit({ professionalType: "artist", priceCents: 1000, ngoShareBps: 1000 }, policy);
    policy.commissionBpsByType.artist = 500;
    expect(r.commissionCents).toBe(30);
  });
});

describe("computeSplit : modèle sans commission (décidé le 12 déc. 2026)", () => {
  it("Exemple 1 sans commission, avec 3 € de contribution volontaire à la plateforme", () => {
    const r = computeSplit({
      professionalType: "artist",
      priceCents: 15000,
      ngoShareBps: 3000,
      freeDonationCents: 500,
      platformTipCents: 300,
      stripeFeeCents: 260,
    });
    expect(r.commissionCents).toBe(0);
    expect(r.grossCents).toBe(15800);
    expect(r.ngoTotalCents).toBe(5000);
    expect(r.professionalNetCents).toBe(10500);
    expect(r.platformNetCents).toBe(40); // 3 € de contribution − 2,60 € de frais
  });
  it("sans contribution volontaire, la plateforme paie les frais à perte", () => {
    const r = computeSplit({ professionalType: "merchant", priceCents: 4000, ngoShareBps: 1000, stripeFeeCents: 85 });
    expect(r.professionalNetCents).toBe(3600);
    expect(r.platformNetCents).toBe(-85);
  });
});

describe("computeSplit : invariant sur 10 000 cas aléatoires", () => {
  it("chaque centime est attribué exactement une fois", () => {
    let seed = 42;
    const rand = (max: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed % max;
    };
    const policies: SplitPolicy[] = [
      DEFAULT_SPLIT_POLICY,
      COMMISSION_3,
      { ...DEFAULT_SPLIT_POLICY, contributionMode: "added_to_price" },
      { ...DEFAULT_SPLIT_POLICY, stripeFeeBearer: "professional" },
    ];
    for (let i = 0; i < 10_000; i++) {
      const priceCents = 1 + rand(1_000_000);
      const input = {
        professionalType: (i % 2 ? "artist" : "merchant") as "artist" | "merchant",
        priceCents,
        ngoShareBps: rand(5001),
        freeDonationCents: rand(2000),
        professionalContributionCents: rand(Math.floor(priceCents / 4) + 1),
        stripeFeeCents: rand(Math.floor(priceCents / 20) + 1),
        platformTipCents: rand(1000),
      };
      const policy = policies[i % policies.length];
      let r;
      try {
        r = computeSplit(input, policy);
      } catch (e) {
        expect((e as Error).message).toMatch(/négative/);
        continue;
      }
      expect(r.ngoTotalCents + r.professionalNetCents + r.platformNetCents + r.stripeFeeCents).toBe(r.grossCents);
      for (const v of [r.grossCents, r.ngoTotalCents, r.professionalNetCents, r.commissionCents, r.platformNetCents]) {
        expect(Number.isInteger(v)).toBe(true);
      }
    }
  });
});
