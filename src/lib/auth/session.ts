import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { hasRole, isRole, type Role } from "./roles";

export interface SessionUser {
  id: string;
  email: string | null;
  roles: Role[];
}

/** Utilisateur connecté (identité vérifiée par Supabase) et ses rôles lus en base, ou null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  await connection(); // toujours évalué à la requête, jamais au build
  if (!isSupabaseConfigured()) return null;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  const userId = data.claims.sub;
  const roles = await loadRoles(userId);
  return { id: userId, email: typeof data.claims.email === "string" ? data.claims.email : null, roles };
}

/**
 * Rôles lus côté serveur avec la clé de service, pour l'identifiant VÉRIFIÉ ci-dessus.
 * Ne dépend pas des droits du rôle « authenticated » : un réglage de la base ne peut
 * pas, à lui seul, bloquer un administrateur. Une erreur est journalisée, jamais masquée.
 */
async function loadRoles(userId: string): Promise<Role[]> {
  const { data: rows, error } = await createSupabaseAdminClient()
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);
  if (error) {
    console.error("[auth] Lecture des rôles impossible :", error.code, error.message);
    return [];
  }
  return (rows ?? []).map((r) => r.role).filter(isRole);
}

/** À appeler en tête de chaque espace protégé : redirige si l'accès n'est pas permis. */
export async function requireRole(role: Role): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/connexion");
  if (!hasRole(user.roles, role)) redirect("/acces-refuse");
  return user;
}
