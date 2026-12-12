import { describe, expect, it } from "vitest";
import { availableActions, isSelectable, transition, TransitionError } from "./status";

describe("cycle de vie d'une ONG", () => {
  it("suit le parcours normal : demande → vérification → validée", () => {
    expect(transition("submitted", "start_review").next).toBe("in_review");
    const v = transition("in_review", "validate");
    expect(v.next).toBe("validated");
    expect(v.grantsLabel).toBe(true);
  });
  it("interdit de valider sans passer par la vérification", () => {
    expect(() => transition("submitted", "validate")).toThrow(TransitionError);
  });
  it("une ONG retirée ne peut plus rien faire", () => {
    expect(availableActions("removed")).toEqual([]);
    expect(() => transition("removed", "reinstate")).toThrow(TransitionError);
  });
  it("suspendre puis rétablir", () => {
    expect(transition("validated", "suspend").next).toBe("suspended");
    expect(transition("suspended", "reinstate").next).toBe("validated");
    expect(() => transition("in_review", "suspend")).toThrow(TransitionError);
  });
  it("exige une note pour refuser, suspendre ou demander des compléments", () => {
    expect(transition("in_review", "reject").requiresNote).toBe(true);
    expect(transition("validated", "suspend").requiresNote).toBe(true);
    expect(transition("submitted", "request_info").requiresNote).toBe(true);
    expect(transition("in_review", "validate").requiresNote).toBe(false);
  });
  it("affiche les bonnes actions selon l'état", () => {
    expect(availableActions("submitted")).toEqual(["start_review", "request_info", "reject"]);
    expect(availableActions("in_review")).toEqual(["request_info", "validate", "reject"]);
    expect(availableActions("validated")).toEqual(["reject", "suspend"]);
  });
  it("seules les ONG validées sont sélectionnables", () => {
    expect(isSelectable("validated")).toBe(true);
    for (const s of ["submitted", "in_review", "suspended", "removed"] as const) expect(isSelectable(s)).toBe(false);
  });
});
