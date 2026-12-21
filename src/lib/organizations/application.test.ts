import { describe, expect, it } from "vitest";
import { parseApplicationForm, parseOfficialNumber, slugify } from "./application";

function form(values: Record<string, string | string[]>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(values)) for (const x of [v].flat()) f.append(k, x);
  return f;
}

const valid = {
  name: "Ocean Care",
  officialNumber: "123 456 789",
  addressLine1: "12 rue des Palmiers",
  postalCode: "97110",
  city: "Pointe-à-Pitre",
  description: "Association de protection des océans et de la vie marine en Guadeloupe.",
  contactEmail: "contact@oceancare.example",
  categoryId: "5",
  website: "oceancare.example",
  videoUrl: "",
};

describe("parseOfficialNumber", () => {
  it("reconnaît SIREN, SIRET et RNA dans une seule case", () => {
    expect(parseOfficialNumber("123 456 789")).toEqual({ siren: "123456789", rna: "" });
    expect(parseOfficialNumber("123 456 789 00012")).toEqual({ siren: "123456789", rna: "" });
    expect(parseOfficialNumber("w971234567")).toEqual({ siren: "", rna: "W971234567" });
    expect(parseOfficialNumber("12345")).toBeNull();
  });
});

describe("parseApplicationForm", () => {
  it("accepte une demande complète et normalise les champs", () => {
    const r = parseApplicationForm(form(valid));
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.siren).toBe("123456789");
    expect(r.data.rna).toBe("");
    expect(r.data.website).toBe("https://oceancare.example");
    expect(r.data.categoryIds).toEqual([5]);
    expect(r.data.primaryCategoryId).toBe(5);
    expect(r.data.videoUrl).toBeNull();
    expect(r.data.claimsTaxReceipts).toBe(false);
  });
  it("exige un numéro officiel valide", () => {
    expect(parseApplicationForm(form({ ...valid, officialNumber: "" })).success).toBe(false);
    expect(parseApplicationForm(form({ ...valid, officialNumber: "X123" })).success).toBe(false);
    expect(parseApplicationForm(form({ ...valid, officialNumber: "W971234567" })).success).toBe(true);
  });
  it("exige l'adresse et une rubrique", () => {
    expect(parseApplicationForm(form({ ...valid, postalCode: "971" })).success).toBe(false);
    expect(parseApplicationForm(form({ ...valid, categoryId: "" })).success).toBe(false);
  });
  it("n'accepte qu'une vidéo YouTube ou Vimeo", () => {
    expect(parseApplicationForm(form({ ...valid, videoUrl: "https://youtu.be/dQw4w9WgXcQ" })).success).toBe(true);
    expect(parseApplicationForm(form({ ...valid, videoUrl: "https://exemple.com/x.mp4" })).success).toBe(false);
  });
  it("lit la case « habilitée à délivrer des reçus fiscaux »", () => {
    const r = parseApplicationForm(form({ ...valid, claimsTaxReceipts: "on" }));
    expect(r.success && r.data.claimsTaxReceipts).toBe(true);
  });
});

describe("slugify", () => {
  it("produit une adresse lisible", () => {
    expect(slugify("Ocean Care !")).toBe("ocean-care");
    expect(slugify("Perruques & Vie")).toBe("perruques-et-vie");
    expect(slugify("Éducation pour Tous — Guadeloupe")).toBe("education-pour-tous-guadeloupe");
    expect(slugify("!!!")).toBe("association");
  });
});
