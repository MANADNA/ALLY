import { requireRole } from "@/lib/auth/session";
import type { Role } from "@/lib/auth/roles";

/** Vérifie le rôle côté serveur avant d’afficher un espace protégé. */
export async function RoleGate({ role, children }: { role: Role; children: React.ReactNode }) {
  await requireRole(role);
  return <>{children}</>;
}
