import { describe, expect, it } from "vitest";
import { parseEmailLinkType, pickNextPath, safeNextPath } from "./redirect";

describe("safeNextPath", () => {
  it("garde les chemins internes", () => {
    expect(safeNextPath("/associations/inscription")).toBe("/associations/inscription");
  });
  it("refuse les redirections vers un autre site", () => {
    for (const bad of ["https://pirate.example", "//pirate.example", "/\\pirate.example", "pirate", null, undefined]) {
      expect(safeNextPath(bad)).toBe("/");
    }
  });
});

describe("parseEmailLinkType", () => {
  it("accepte les liens de connexion et d'inscription", () => {
    for (const t of ["email", "magiclink", "signup", "invite"]) expect(parseEmailLinkType(t)).toBe(t);
  });
  it("refuse les autres types", () => {
    for (const bad of ["recovery", "email_change", "", null, undefined, 3]) expect(parseEmailLinkType(bad)).toBeNull();
  });
});

describe("pickNextPath", () => {
  it("préfère la page indiquée dans le lien", () => {
    expect(pickNextPath("/pro/paiements", "/ong")).toBe("/pro/paiements");
  });
  it("utilise le cookie si le lien n'en indique pas", () => {
    expect(pickNextPath(null, "/pro/paiements")).toBe("/pro/paiements");
  });
  it("va sur la page Bienvenue (aiguillage) par défaut ou si l'adresse est dangereuse", () => {
    expect(pickNextPath(null, undefined)).toBe("/bienvenue");
    expect(pickNextPath("https://pirate.example", "//pirate.example")).toBe("/bienvenue");
    expect(pickNextPath("/", "")).toBe("/bienvenue");
  });
});
