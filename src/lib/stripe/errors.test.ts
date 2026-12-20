import { describe, expect, it } from "vitest";
import { STRIPE_GENERIC_ERROR, connectErrorMessage, stripeErrorDetail } from "./errors";

describe("stripeErrorDetail", () => {
  it("résume type, code et message", () => {
    expect(stripeErrorDetail({ type: "StripeInvalidRequestError", code: "parameter_unknown", message: "Bad" }))
      .toBe("[StripeInvalidRequestError / parameter_unknown] Bad");
  });
  it("garde le message seul s'il n'y a ni type ni code", () => {
    expect(stripeErrorDetail(new Error("Stripe non configuré"))).toBe("Stripe non configuré");
  });
  it("tronque les messages trop longs", () => {
    expect(stripeErrorDetail({ message: "x".repeat(500) })).toHaveLength(300);
  });
});

describe("connectErrorMessage", () => {
  it("n'affiche rien sans erreur", () => {
    expect(connectErrorMessage(undefined, "détail", true)).toBeUndefined();
  });
  it("montre le détail aux administrateurs seulement", () => {
    expect(connectErrorMessage("1", "[x] Bad", true)).toContain("[x] Bad");
    expect(connectErrorMessage("1", "[x] Bad", false)).toBe(STRIPE_GENERIC_ERROR);
  });
});
