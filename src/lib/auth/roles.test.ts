import { describe, expect, it } from "vitest";
import { areaForPath, decideAccess, hasRole, isRole } from "./roles";

describe("areaForPath", () => {
  it("reconnaît les espaces protégés", () => {
    expect(areaForPath("/pro")?.role).toBe("professional");
    expect(areaForPath("/pro/transactions")?.role).toBe("professional");
    expect(areaForPath("/ong/dons")?.role).toBe("ngo_member");
    expect(areaForPath("/admin")?.role).toBe("admin");
  });
  it("laisse publiques les autres pages, y compris celles qui commencent pareil", () => {
    expect(areaForPath("/")).toBeNull();
    expect(areaForPath("/payer/abc")).toBeNull();
    expect(areaForPath("/produits")).toBeNull();
    expect(areaForPath("/administratif")).toBeNull();
    expect(areaForPath("/ongles")).toBeNull();
  });
});

describe("decideAccess", () => {
  it("page publique : accessible sans connexion", () => {
    expect(decideAccess("/", null)).toEqual({ allowed: true });
  });
  it("espace protégé sans connexion : connexion demandée", () => {
    expect(decideAccess("/pro", null)).toEqual({ allowed: false, reason: "login_required" });
  });
  it("mauvais rôle : refusé", () => {
    expect(decideAccess("/admin", { roles: ["professional"] })).toEqual({ allowed: false, reason: "forbidden" });
    expect(decideAccess("/ong", { roles: ["customer"] })).toEqual({ allowed: false, reason: "forbidden" });
    expect(decideAccess("/mon-espace/contributions", { roles: ["customer"] })).toEqual({ allowed: true });
    expect(decideAccess("/mon-espace", null)).toEqual({ allowed: false, reason: "login_required" });
    expect(decideAccess("/pro", { roles: ["ngo_member"] })).toEqual({ allowed: false, reason: "forbidden" });
  });
  it("bon rôle : autorisé", () => {
    expect(decideAccess("/pro/reglages", { roles: ["customer", "professional"] })).toEqual({ allowed: true });
  });
  it("l'administrateur accède à tous les espaces", () => {
    for (const p of ["/pro", "/ong", "/admin"]) expect(decideAccess(p, { roles: ["admin"] })).toEqual({ allowed: true });
  });
});

describe("hasRole / isRole", () => {
  it("fonctionne", () => {
    expect(hasRole(["customer"], "professional")).toBe(false);
    expect(isRole("admin")).toBe(true);
    expect(isRole("superadmin")).toBe(false);
  });
});
