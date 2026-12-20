/**
 * Textes juridiques : structure commune.
 * Les textes sont des BROUILLONS (première version du 20 déc. 2026), à faire relire par un avocat
 * avant l'ouverture au public. Les éléments entre crochets [ainsi] sont à compléter.
 * Le nom de l'application vient toujours de APP_NAME, jamais écrit en dur.
 */
export interface LegalSection {
  title: string;
  /** Paragraphes, dans l'ordre. */
  paragraphs?: string[];
  /** Liste à puces affichée après les paragraphes. */
  items?: string[];
}

export interface LegalDocument {
  /** Adresse de la page, sans barre oblique (ex. « cgu »). */
  slug: string;
  title: string;
  /** Titre court pour le pied de page. */
  shortTitle: string;
  /** Date de la version, en toutes lettres. */
  version: string;
  intro: string[];
  sections: LegalSection[];
}

/** Version commune à tous les brouillons. */
export const LEGAL_DRAFT_VERSION = "brouillon du 20 décembre 2026";
