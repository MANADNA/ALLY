import "server-only";
import { requireRole, type SessionUser } from "@/lib/auth/session";
import { getMyOrganization } from "./queries";
import { getOrganizationProfile, type OrganizationProfile } from "./posts";

/** Membre d'association connecté et son association (null si aucune n'est rattachée au compte). */
export async function requireOrganizationMember(): Promise<{ user: SessionUser; org: OrganizationProfile | null }> {
  const user = await requireRole("ngo_member");
  const mine = await getMyOrganization(user.id);
  const org = mine ? await getOrganizationProfile(mine.id) : null;
  return { user, org };
}
