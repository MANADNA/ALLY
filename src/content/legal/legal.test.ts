import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { APP_NAME } from "@/config/app";
import { LEGAL_DOCUMENTS, splitPlaceholders } from "./index";

const here = join(process.cwd(), "src/content/legal");

describe("textes juridiques", () => {
  it("contient les quatre textes attendus, chacun avec une page", () => {
    expect(LEGAL_DOCUMENTS.map((d) => d.slug)).toEqual(["cgu", "confidentialite", "mentions-legales", "charte-ong"]);
    for (const d of LEGAL_DOCUMENTS) {
      expect(existsSync(join(process.cwd(), "src/app", d.slug, "page.tsx"))).toBe(true);
    }
  });

  it("chaque texte est marqué comme brouillon et a du contenu", () => {
    for (const d of LEGAL_DOCUMENTS) {
      expect(d.version).toMatch(/brouillon/);
      expect(d.intro.length).toBeGreaterThan(0);
      expect(d.sections.length).toBeGreaterThan(0);
      for (const s of d.sections) {
        expect((s.paragraphs?.length ?? 0) + (s.items?.length ?? 0)).toBeGreaterThan(0);
      }
    }
  });

  it("n'écrit jamais le nom ni le domaine en dur (toujours APP_NAME / APP_DOMAIN)", () => {
    for (const file of readdirSync(here).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"))) {
      expect(readFileSync(join(here, file), "utf8"), file).not.toMatch(/natisse/i);
    }
    expect(JSON.stringify(LEGAL_DOCUMENTS)).toContain(APP_NAME);
  });

  it("ne présente jamais la contribution volontaire comme un don déductible", () => {
    const cgu = JSON.stringify(LEGAL_DOCUMENTS[0]);
    expect(cgu).toMatch(/ce n'est pas un don/);
    expect(cgu).toMatch(/aucune réduction d'impôt/);
  });
});

describe("splitPlaceholders", () => {
  it("isole les éléments à compléter entre crochets", () => {
    expect(splitPlaceholders("Société : [RAISON SOCIALE], siège [ADRESSE].")).toEqual([
      { text: "Société : ", placeholder: false },
      { text: "[RAISON SOCIALE]", placeholder: true },
      { text: ", siège ", placeholder: false },
      { text: "[ADRESSE]", placeholder: true },
      { text: ".", placeholder: false },
    ]);
  });

  it("laisse un texte sans crochets intact", () => {
    expect(splitPlaceholders("Texte simple")).toEqual([{ text: "Texte simple", placeholder: false }]);
  });
});
