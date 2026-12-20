import { cgu } from "./cgu";
import { charteOng } from "./charte-ong";
import { confidentialite } from "./confidentialite";
import { mentionsLegales } from "./mentions-legales";
import type { LegalDocument } from "./types";

export type { LegalDocument, LegalSection } from "./types";
export { cgu, charteOng, confidentialite, mentionsLegales };

/** Tous les textes juridiques, dans l'ordre du pied de page. */
export const LEGAL_DOCUMENTS: readonly LegalDocument[] = [cgu, confidentialite, mentionsLegales, charteOng];

/** Découpe un texte en morceaux pour surligner les éléments à compléter, écrits [entre crochets]. */
export function splitPlaceholders(text: string): { text: string; placeholder: boolean }[] {
  return text
    .split(/(\[[^\]]+\])/)
    .filter((part) => part !== "")
    .map((part) => ({ text: part, placeholder: /^\[[^\]]+\]$/.test(part) }));
}
