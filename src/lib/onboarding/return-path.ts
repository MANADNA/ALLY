/** Pages où Stripe peut renvoyer après l'inscription (jamais une adresse libre). */
const RETURN_PATHS = ["/pro/paiements", "/bienvenue/pro", "/ong/paiements", "/bienvenue/association"] as const;

export function stripeReturnPath(raw: unknown, fallback: (typeof RETURN_PATHS)[number]): string {
  return typeof raw === "string" && (RETURN_PATHS as readonly string[]).includes(raw) ? raw : fallback;
}
