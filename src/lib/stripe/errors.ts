/**
 * Résumé lisible d'une erreur Stripe (type, code, message), sans donnée sensible :
 * Stripe ne met jamais de clé ni de donnée bancaire dans ses messages d'erreur.
 * Affiché seulement aux administrateurs, pour diagnostiquer une inscription qui échoue.
 */
export function stripeErrorDetail(e: unknown): string {
  if (!e || typeof e !== "object") return String(e).slice(0, 300);
  const { type, code, message } = e as { type?: unknown; code?: unknown; message?: unknown };
  const parts = [type, code].filter((p): p is string => typeof p === "string" && p !== "");
  const text = typeof message === "string" ? message : "Erreur inconnue";
  return (parts.length ? `[${parts.join(" / ")}] ${text}` : text).slice(0, 300);
}

export const STRIPE_GENERIC_ERROR = "Stripe n’a pas répondu. Réessayez dans un instant.";

/** Message à afficher : le détail Stripe pour un administrateur, le message général sinon. */
export function connectErrorMessage(flag: string | undefined, detail: string | undefined, isAdmin: boolean): string | undefined {
  if (!flag) return undefined;
  if (isAdmin && detail) return `${STRIPE_GENERIC_ERROR} Détail (visible par les administrateurs) : ${detail.slice(0, 300)}`;
  return STRIPE_GENERIC_ERROR;
}
