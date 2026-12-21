import { describe, expect, it } from "vitest";
import { centsToFrenchWords, integerToFrenchWords } from "./words";

describe("integerToFrenchWords", () => {
  it.each([
    [0, "zéro"], [1, "un"], [16, "seize"], [17, "dix-sept"], [21, "vingt et un"], [22, "vingt-deux"],
    [70, "soixante-dix"], [71, "soixante et onze"], [77, "soixante-dix-sept"], [80, "quatre-vingts"], [81, "quatre-vingt-un"],
    [90, "quatre-vingt-dix"], [91, "quatre-vingt-onze"], [99, "quatre-vingt-dix-neuf"], [100, "cent"], [101, "cent un"],
    [200, "deux cents"], [201, "deux cent un"], [280, "deux cent quatre-vingts"], [1000, "mille"], [1001, "mille un"],
    [2000, "deux mille"], [80_000, "quatre-vingt mille"], [200_000, "deux cent mille"], [1_000_000, "un million"],
    [2_500_000, "deux millions cinq cent mille"], [1_234_567, "un million deux cent trente-quatre mille cinq cent soixante-sept"],
  ])("%i → %s", (n, words) => expect(integerToFrenchWords(n)).toBe(words));

  it("refuse les nombres négatifs ou décimaux", () => {
    expect(() => integerToFrenchWords(-1)).toThrow();
    expect(() => integerToFrenchWords(1.5)).toThrow();
  });
});

describe("centsToFrenchWords", () => {
  it.each([
    [100, "un euro"], [500, "cinq euros"], [12_350, "cent vingt-trois euros et cinquante centimes"],
    [1, "un centime"], [7_101, "soixante et onze euros et un centime"], [100_000_000, "un million d’euros"],
    [100_020_000, "un million deux cents euros"], [0, "zéro euro"],
  ])("%i centimes → %s", (cents, words) => expect(centsToFrenchWords(cents)).toBe(words));
});
