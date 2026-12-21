import { describe, expect, it } from "vitest";
import { impactByUnit, organizationProfileSchema, postSchema, projectSchema } from "./content";

describe("fiche publique", () => {
  const base = { description: "Une association qui agit pour les océans depuis 2010.", website: "", logoUrl: "", coverImageUrl: "", contactEmail: "", videoUrl: "" };
  it("accepte des champs facultatifs vides", () => {
    const r = organizationProfileSchema.parse(base);
    expect(r).toMatchObject({ website: null, logoUrl: null, coverImageUrl: null, contactEmail: null });
  });
  it("complète et sécurise les adresses", () => {
    const r = organizationProfileSchema.parse({ ...base, website: "exemple.org", logoUrl: "http://exemple.org/logo.png" });
    expect(r.website).toBe("https://exemple.org");
    expect(r.logoUrl).toBe("https://exemple.org/logo.png");
  });
  it("refuse une adresse dangereuse", () => {
    expect(organizationProfileSchema.safeParse({ ...base, logoUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(organizationProfileSchema.safeParse({ ...base, videoUrl: "https://exemple.com/v.mp4" }).success).toBe(false);
    expect(organizationProfileSchema.parse({ ...base, videoUrl: "https://youtu.be/dQw4w9WgXcQ" }).videoUrl).toBe("https://youtu.be/dQw4w9WgXcQ");
  });
});

describe("projet", () => {
  it("objectif en euros → centimes entiers", () => {
    expect(projectSchema.parse({ title: "Nouveau puits", summary: "", imageUrl: "", goalCents: "1 500,50" }).goalCents).toBe(150050);
    expect(projectSchema.parse({ title: "Nouveau puits", summary: "", imageUrl: "", goalCents: "" }).goalCents).toBeNull();
    expect(projectSchema.safeParse({ title: "Nouveau puits", summary: "", imageUrl: "", goalCents: "0" }).success).toBe(false);
  });
});

describe("publication", () => {
  const base = { kind: "result", title: "Bilan de l’hiver", body: "", projectId: "", imageUrl: "", impactValue: "", impactUnit: "" };
  it("chiffre d'impact facultatif mais complet", () => {
    expect(postSchema.parse({ ...base, impactValue: "1 200", impactUnit: "repas servis" })).toMatchObject({ impactValue: 1200, impactUnit: "repas servis" });
    expect(postSchema.safeParse({ ...base, impactValue: "1200" }).success).toBe(false);
    expect(postSchema.safeParse({ ...base, impactValue: "12,5", impactUnit: "kg" }).success).toBe(false);
  });
  it("refuse un type inconnu", () => {
    expect(postSchema.safeParse({ ...base, kind: "pub" }).success).toBe(false);
  });
});

describe("impactByUnit", () => {
  it("additionne par unité et ignore les publications retirées", () => {
    const r = impactByUnit([
      { hidden: false, impact_value: 100, impact_unit: "repas servis" },
      { hidden: false, impact_value: 50, impact_unit: "Repas servis " },
      { hidden: true, impact_value: 999, impact_unit: "repas servis" },
      { hidden: false, impact_value: 300, impact_unit: "arbres plantés" },
      { hidden: false, impact_value: null, impact_unit: null },
    ]);
    expect(r).toEqual([{ unit: "arbres plantés", value: 300 }, { unit: "repas servis", value: 150 }]);
  });
});
