import "server-only";
import { requireRole } from "@/lib/auth/session";
import { listCustomerContributions } from "@/lib/contributions/queries";

/** Particulier connecté et ses paiements solidaires (faits connecté ou avec son adresse email). */
export async function loadMySpace() {
  const user = await requireRole("customer");
  const contributions = await listCustomerContributions(user);
  return { user, contributions };
}

export function firstName(email: string | null): string {
  const local = email?.split("@")[0]?.split(/[._-]/)[0] ?? "";
  return local ? local[0].toUpperCase() + local.slice(1) : "";
}
