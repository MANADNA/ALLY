import { describe, expect, it } from "vitest";
import { passwordProblem } from "./password";

describe("passwordProblem", () => {
  it("accepte un mot de passe assez long et confirmé", () => {
    expect(passwordProblem("soleil-971", "soleil-971")).toBeNull();
  });
  it("refuse un mot de passe trop court ou absent", () => {
    expect(passwordProblem("court", "court")).toMatch(/au moins 8/);
    expect(passwordProblem(null, null)).toMatch(/au moins 8/);
  });
  it("refuse un mot de passe trop long", () => {
    const long = "a".repeat(73);
    expect(passwordProblem(long, long)).toMatch(/au plus 72/);
  });
  it("refuse une confirmation différente", () => {
    expect(passwordProblem("soleil-971", "soleil-972")).toMatch(/pas identiques/);
  });
});
