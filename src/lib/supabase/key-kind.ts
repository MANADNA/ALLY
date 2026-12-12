/**
 * Type d'une clé Supabase, déduit SANS jamais renvoyer la clé :
 * - nouvelles clés : préfixe sb_secret_ / sb_publishable_
 * - anciennes clés JWT : champ « role » (service_role / anon) dans la charge utile.
 */
export type KeyKind = "secrète (service)" | "publique (anon)" | "inconnue" | "absente";

export function keyKind(raw: string | undefined): KeyKind {
  const key = raw?.trim();
  if (!key) return "absente";
  if (key.startsWith("sb_secret_")) return "secrète (service)";
  if (key.startsWith("sb_publishable_")) return "publique (anon)";
  const parts = key.split(".");
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as { role?: unknown };
      if (payload.role === "service_role") return "secrète (service)";
      if (payload.role === "anon") return "publique (anon)";
    } catch {
      return "inconnue";
    }
  }
  return "inconnue";
}
