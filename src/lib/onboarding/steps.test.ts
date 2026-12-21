import { describe, expect, it } from "vitest";
import { isOnboardingPath, nextDestination, orgStep, proStep, type OnboardingState } from "./steps";

const base: OnboardingState = { isAdmin: false, chosen: null, pro: null, org: null };

describe("nextDestination", () => {
  it("affiche le choix pour un nouveau compte", () => {
    expect(nextDestination(base)).toBeNull();
  });
  it("suit le choix fait", () => {
    expect(nextDestination({ ...base, chosen: "particulier" })).toBe("/mon-espace");
    expect(nextDestination({ ...base, chosen: "pro" })).toBe("/bienvenue/pro");
    expect(nextDestination({ ...base, chosen: "association" })).toBe("/bienvenue/association");
  });
  it("reprend le parcours pro là où il s'est arrêté", () => {
    expect(nextDestination({ ...base, pro: { stripeReady: false, hasLink: false } })).toBe("/bienvenue/pro");
    expect(nextDestination({ ...base, pro: { stripeReady: true, hasLink: false } })).toBe("/bienvenue/pro");
    expect(nextDestination({ ...base, chosen: "particulier", pro: { stripeReady: true, hasLink: true } })).toBe("/pro");
  });
  it("reprend le parcours association", () => {
    expect(nextDestination({ ...base, org: { status: "submitted", stripeReady: false } })).toBe("/bienvenue/association");
    expect(nextDestination({ ...base, org: { status: "validated", stripeReady: false } })).toBe("/bienvenue/association");
    expect(nextDestination({ ...base, org: { status: "validated", stripeReady: true } })).toBe("/ong");
  });
  it("envoie l'administrateur à l'administration", () => {
    expect(nextDestination({ ...base, isAdmin: true, pro: { stripeReady: true, hasLink: true } })).toBe("/admin");
  });
});

describe("étapes", () => {
  it("pro : profil, paiements, premier lien", () => {
    expect(proStep(null)).toBe("profile");
    expect(proStep({ stripeReady: false, hasLink: true })).toBe("payments");
    expect(proStep({ stripeReady: true, hasLink: false })).toBe("first_link");
    expect(proStep({ stripeReady: true, hasLink: true })).toBe("done");
  });
  it("association : demande, validation, paiements", () => {
    expect(orgStep(null)).toBe("application");
    expect(orgStep({ status: "in_review", stripeReady: false })).toBe("review");
    expect(orgStep({ status: "removed", stripeReady: false })).toBe("refused");
    expect(orgStep({ status: "validated", stripeReady: false })).toBe("payments");
    expect(orgStep({ status: "validated", stripeReady: true })).toBe("done");
  });
  it("reconnaît les choix valides", () => {
    expect(isOnboardingPath("pro")).toBe(true);
    expect(isOnboardingPath("admin")).toBe(false);
  });
});

import { stripeReturnPath } from "./return-path";
describe("stripeReturnPath", () => {
  it("n'accepte que les pages prévues", () => {
    expect(stripeReturnPath("/bienvenue/pro", "/pro/paiements")).toBe("/bienvenue/pro");
    expect(stripeReturnPath("https://evil.example", "/pro/paiements")).toBe("/pro/paiements");
    expect(stripeReturnPath(undefined, "/ong/paiements")).toBe("/ong/paiements");
  });
});
