/** Paramètres de la bibliothèque publique, lus depuis l'adresse (?cause=…&q=…&tri=…). L'ancien ?rubrique= reste accepté. */
export const SORTS = { transparence: "Transparence", nom: "Nom", recentes: "Plus récentes" } as const;
export type LibrarySort = keyof typeof SORTS;

export interface LibraryQuery {
  category: string | null;
  search: string;
  sort: LibrarySort;
}

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export function parseLibraryQuery(params: Record<string, string | string[] | undefined>): LibraryQuery {
  const category = (first(params.cause) ?? first(params.rubrique))?.trim().toLowerCase() || null;
  const search = (first(params.q) ?? "").trim().slice(0, 80);
  const tri = first(params.tri);
  const sort: LibrarySort = tri && tri in SORTS ? (tri as LibrarySort) : "transparence";
  return { category: category && /^[a-z0-9-]{1,40}$/.test(category) ? category : null, search, sort };
}

/** Échappe les caractères spéciaux d'un motif SQL ILIKE. */
export function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (c) => `\\${c}`);
}
