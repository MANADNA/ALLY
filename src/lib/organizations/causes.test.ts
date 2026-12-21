import { describe, expect, it } from "vitest";
import { causeIcon, CAUSE_ICONS } from "./causes";

describe("causes", () => {
  it("donne une icône à chacune des 7 causes", () => {
    expect(Object.keys(CAUSE_ICONS)).toHaveLength(7);
    expect(causeIcon("sante")).toBe("🩺");
  });
  it("cœur par défaut pour une cause inconnue", () => {
    expect(causeIcon("autre")).toBe("💙");
  });
});
