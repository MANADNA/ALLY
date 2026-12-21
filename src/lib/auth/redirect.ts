/** Chemin de retour après connexion : seulement un chemin interne, jamais une autre adresse. */
export function safeNextPath(raw: unknown): string {
  if (typeof raw !== "string") return "/";
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return "/";
  return raw.slice(0, 200);
}

/** Cookie qui garde la page demandée pendant l'envoi du lien (lien ouvert dans le même navigateur). */
export const NEXT_PATH_COOKIE = "natisse_suite";

/**
 * Page d'arrivée par défaut après connexion : /bienvenue envoie chacun à la bonne étape
 * (choix « Je suis… » pour un nouveau compte, sinon son espace ou l'étape à terminer).
 */
export const DEFAULT_AFTER_LOGIN = "/bienvenue";

/** Types de lien email acceptés au retour (connexion, inscription, invitation). */
const EMAIL_LINK_TYPES = ["email", "magiclink", "signup", "invite"] as const;
export type EmailLinkType = (typeof EMAIL_LINK_TYPES)[number];

export function parseEmailLinkType(raw: unknown): EmailLinkType | null {
  return typeof raw === "string" && (EMAIL_LINK_TYPES as readonly string[]).includes(raw) ? (raw as EmailLinkType) : null;
}

/** Page de retour : celle du lien, sinon celle gardée en cookie, sinon la page par défaut. */
export function pickNextPath(fromLink: unknown, fromCookie: unknown): string {
  for (const raw of [fromLink, fromCookie]) {
    if (typeof raw === "string" && raw !== "") {
      const path = safeNextPath(raw);
      if (path !== "/") return path;
    }
  }
  return DEFAULT_AFTER_LOGIN;
}
