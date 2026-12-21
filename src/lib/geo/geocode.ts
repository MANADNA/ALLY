/**
 * Géocodage d'une adresse française (métropole et outre-mer) avec le service public
 * de l'IGN (Géoplateforme, ex-API Adresse). Gratuit, sans clé. En cas d'échec : null,
 * jamais d'erreur bloquante (la personne n'apparaît simplement pas sur la carte).
 */
export interface Coords {
  latitude: number;
  longitude: number;
}

const ENDPOINT = "https://data.geopf.fr/geocodage/search";
/** En dessous de ce score, le résultat est trop incertain pour être affiché. */
const MIN_SCORE = 0.4;

export function addressQuery(a: { line1?: string | null; postalCode?: string | null; city?: string | null }): string | null {
  const q = [a.line1, a.postalCode, a.city].map((s) => s?.trim()).filter(Boolean).join(" ");
  return a.city?.trim() || a.postalCode?.trim() ? q : null;
}

/** Lit la réponse GeoJSON du service ; null si elle est vide, incertaine ou mal formée. */
export function parseGeocodeResponse(json: unknown): Coords | null {
  const feature = (json as { features?: unknown[] } | null)?.features?.[0] as
    | { geometry?: { coordinates?: unknown }; properties?: { score?: unknown } }
    | undefined;
  const coords = feature?.geometry?.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return null;
  const [longitude, latitude] = coords;
  if (typeof latitude !== "number" || typeof longitude !== "number") return null;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  const score = feature?.properties?.score;
  if (typeof score === "number" && score < MIN_SCORE) return null;
  return { latitude, longitude };
}

export async function geocodeAddress(a: Parameters<typeof addressQuery>[0]): Promise<Coords | null> {
  const q = addressQuery(a);
  if (!q) return null;
  try {
    const res = await fetch(`${ENDPOINT}?${new URLSearchParams({ q, limit: "1", index: "address" })}`, {
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) {
      console.error("[géocodage]", res.status);
      return null;
    }
    return parseGeocodeResponse(await res.json());
  } catch (e) {
    console.error("[géocodage]", e instanceof Error ? e.message : e);
    return null;
  }
}
