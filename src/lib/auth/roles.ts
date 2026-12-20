/**
 * Rôles et espaces protégés. Logique pure, testée sans base de données.
 * Les mêmes rôles existent dans la base (type app_role).
 */
export const ROLES = ["professional", "customer", "ngo_member", "admin"] as const;
export type Role = (typeof ROLES)[number];

export interface ProtectedArea {
  prefix: string;
  role: Role;
  label: string;
}

/** Espaces réservés. L'administrateur a accès à tous les espaces. */
export const PROTECTED_AREAS: readonly ProtectedArea[] = [
  { prefix: "/mon-espace", role: "customer", label: "Mon espace (achats et dons)" },
  { prefix: "/pro", role: "professional", label: "Espace professionnel" },
  { prefix: "/ong", role: "ngo_member", label: "Espace ONG" },
  { prefix: "/admin", role: "admin", label: "Administration" },
];

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

/** L'espace protégé correspondant à un chemin, ou null pour une page publique. */
export function areaForPath(pathname: string): ProtectedArea | null {
  return PROTECTED_AREAS.find((a) => pathname === a.prefix || pathname.startsWith(`${a.prefix}/`)) ?? null;
}

export function hasRole(roles: readonly Role[], required: Role): boolean {
  return roles.includes(required) || roles.includes("admin");
}

export type AccessDecision = { allowed: true } | { allowed: false; reason: "login_required" | "forbidden" };

export function decideAccess(pathname: string, user: { roles: readonly Role[] } | null): AccessDecision {
  const area = areaForPath(pathname);
  if (!area) return { allowed: true };
  if (!user) return { allowed: false, reason: "login_required" };
  return hasRole(user.roles, area.role) ? { allowed: true } : { allowed: false, reason: "forbidden" };
}
