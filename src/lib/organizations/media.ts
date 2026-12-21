/**
 * Médias de la fiche publique d'une association : vidéo de présentation et photos.
 * Logique pure, testée sans réseau.
 */

/** Nombre maximum de photos sur la fiche publique. */
export const MAX_PHOTOS = 6;
/** Taille maximum d'une image envoyée (déjà réduite dans le navigateur). */
export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export type ImageCheck = { ok: true } | { ok: false; message: string };

export function checkImage(file: { type: string; size: number }): ImageCheck {
  if (!(IMAGE_TYPES as readonly string[]).includes(file.type)) return { ok: false, message: "Format accepté : JPG, PNG ou WebP." };
  if (file.size > MAX_IMAGE_BYTES) return { ok: false, message: "Image trop lourde (3 Mo maximum)." };
  return { ok: true };
}

/**
 * Lien YouTube ou Vimeo collé par l'association → adresse « embed » à afficher dans la page.
 * Toute autre adresse est refusée (null) : on n'intègre jamais un site inconnu.
 */
export function videoEmbedUrl(raw: string | null | undefined): string | null {
  const v = raw?.trim();
  if (!v) return null;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\.|^m\./, "");
  const id = (s: string | null | undefined) => (s && /^[A-Za-z0-9_-]{6,20}$/.test(s) ? s : null);
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const parts = url.pathname.split("/").filter(Boolean);
    const vid = id(url.searchParams.get("v")) ?? (["shorts", "embed", "live"].includes(parts[0] ?? "") ? id(parts[1]) : null);
    return vid ? `https://www.youtube-nocookie.com/embed/${vid}` : null;
  }
  if (host === "youtu.be") {
    const vid = id(url.pathname.slice(1));
    return vid ? `https://www.youtube-nocookie.com/embed/${vid}` : null;
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const num = url.pathname.split("/").filter(Boolean).find((p) => /^\d{5,12}$/.test(p));
    return num ? `https://player.vimeo.com/video/${num}` : null;
  }
  return null;
}
