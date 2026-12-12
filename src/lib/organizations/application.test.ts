import { describe, expect, it } from "vitest";
import { parseApplicationForm, slugify } from "./application";

function form(values: Record<string, string | string[]>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(values)) for (const x of [v].flat()) f.append(k, x);
  return f;
}

const valid = {
  name: "Ocean Care",
  description: "Association de protection des océans et de la vie marine en Guadeloupe.",
  website: "oceancare.example",
  siren: "123 456 789",
  rna: "",
  contactEmail: "contact@oceancare.example",
  categoryIds: ["5", "6"],
  primaryCategoryId: "5",
};

describe("parseApplicationForm", () => {
  it("accepte une demande complète et normalise les champs", () => {
    const r = parseApplicationForm(form(valid));
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.siren).toBe("123456789");
    expect(r.data.website).toBe("https://oceancare.example");
    expect(r.data.categoryIds).toEqual([5, 6]);
    expect(r.data.claimsTaxReceipts).toBe(false);
  });
  it("exige le SIREN ou le RNA", () => {
    const r = parseApplicationForm(form({ ...valid, siren: "", rna: "" }));
    expect(r.success).toBe(false);
  });
  it("accepte un RNA seul et refuse un format faux", () => {
    expect(parseApplicationForm(form({ ...valid, siren: "", rna: "w971234567" })).success).toBe(true);
    expect(parseApplicationForm(form({ ...valid, siren: "12345" })).success).toBe(false);
    expect(parseApplicationForm(form({ ...valid, siren: "", rna: "X123" })).success).toBe(false);
  });
  it("exige une rubrique principale parmi les rubriques choisies", () => {
    expect(parseApplicationForm(form({ ...valid, primaryCategoryId: "2" })).success).toBe(false);
    expect(parseApplicationForm(form({ ...valid, categoryIds: [] })).success).toBe(false);
    expect(parseApplicationForm(form({ ...valid, categoryIds: ["1", "2", "3", "4"], primaryCategoryId: "1" })).success).toBe(false);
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
