import { describe, expect, it } from "vitest";
import { bpsToInput, centsToInput, formatBps, formatCents, MoneyParseError, parseEurosToCents, parsePercentToBps } from "./parse";

describe("parseEurosToCents", () => {
  it("lit les formats français", () => {
    expect(parseEurosToCents("1 000,50")).toBe(100050);
    expect(parseEurosToCents("40")).toBe(4000);
    expect(parseEurosToCents("40,5")).toBe(4050);
    expect(parseEurosToCents("0,01")).toBe(1);
    expect(parseEurosToCents("12.30 €")).toBe(1230);
  });
  it("ne passe jamais par un float (0,29 € reste 29 centimes)", () => {
    expect(parseEurosToCents("0,29")).toBe(29);
    expect(parseEurosToCents("1,15")).toBe(115);
  });
  it("refuse les saisies invalides", () => {
    for (const bad of ["", "abc", "1,234", "-5", "1e3", "12,", "99999999"]) {
      expect(() => parseEurosToCents(bad)).toThrow(MoneyParseError);
    }
  });
});

describe("parsePercentToBps", () => {
  it("lit les pourcentages", () => {
    expect(parsePercentToBps("30")).toBe(3000);
    expect(parsePercentToBps("12,5")).toBe(1250);
    expect(parsePercentToBps("0,25 %")).toBe(25);
    expect(parsePercentToBps("100")).toBe(10000);
  });
  it("refuse au-delà de 100 % ou plus de 2 décimales", () => {
    expect(() => parsePercentToBps("100,01")).toThrow(MoneyParseError);
    expect(() => parsePercentToBps("12,345")).toThrow(MoneyParseError);
  });
});

describe("affichage", () => {
  it("formate et pré-remplit", () => {
    expect(formatCents(100050).replace(/\s/g, " ")).toBe("1 000,50 €");
    expect(formatBps(1250)).toBe("12,5 %");
    expect(centsToInput(4050)).toBe("40,50");
    expect(centsToInput(4000)).toBe("40");
    expect(bpsToInput(1250)).toBe("12,5");
    expect(bpsToInput(3000)).toBe("30");
  });
});
