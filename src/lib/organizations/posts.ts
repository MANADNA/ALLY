import "server-only";
import { connection } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type { PostKind } from "./content";
import type { OrganizationStatus } from "./status";

export interface OrganizationProject {
  id: string;
  organization_id: string;
  title: string;
  summary: string;
  image_url: string | null;
  goal_cents: number | null;
  status: "active" | "completed" | "archived";
  created_at: string;
  completed_at: string | null;
}

export interface OrganizationPost {
  id: string;
  organization_id: string;
  project_id: string | null;
  project_title: string | null;
  kind: PostKind;
  title: string;
  body: string;
  image_url: string | null;
  impact_value: number | null;
  impact_unit: string | null;
  hidden: boolean;
  created_at: string;
}

const PROJECT_COLUMNS = "id, organization_id, title, summary, image_url, goal_cents, status, created_at, completed_at";
const POST_COLUMNS = "id, organization_id, project_id, kind, title, body, image_url, impact_value, impact_unit, hidden, created_at, project:organization_projects(title)";

/** Projets d'une ou plusieurs associations. `publicOnly` : seulement ceux visibles du public. */
export async function listProjects(organizationIds: string[], { publicOnly }: { publicOnly: boolean }): Promise<OrganizationProject[]> {
  await connection();
  if (organizationIds.length === 0) return [];
  let q = createSupabaseAdminClient().from("organization_projects").select(PROJECT_COLUMNS).in("organization_id", organizationIds);
  if (publicOnly) q = q.neq("status", "archived");
  const { data, error } = await q.order("created_at", { ascending: false }).limit(200);
  if (error) {
    console.error("[projets]", error.message);
    return [];
  }
  return ((data ?? []) as OrganizationProject[]).map((p) => ({ ...p, goal_cents: p.goal_cents === null ? null : Number(p.goal_cents) }));
}

/** Publications d'une ou plusieurs associations, les plus récentes d'abord. */
export async function listPosts(organizationIds: string[], { publicOnly, kinds, limit = 50 }: {
  publicOnly: boolean; kinds?: PostKind[]; limit?: number;
}): Promise<OrganizationPost[]> {
  await connection();
  if (organizationIds.length === 0) return [];
  let q = createSupabaseAdminClient().from("organization_posts").select(POST_COLUMNS).in("organization_id", organizationIds);
  if (publicOnly) q = q.eq("hidden", false);
  if (kinds) q = q.in("kind", kinds);
  const { data, error } = await q.order("created_at", { ascending: false }).limit(limit);
  if (error) {
    console.error("[publications]", error.message);
    return [];
  }
  type R = Omit<OrganizationPost, "project_title"> & { project: { title: string } | null };
  return ((data ?? []) as unknown as R[]).map(({ project, ...p }) => ({
    ...p, impact_value: p.impact_value === null ? null : Number(p.impact_value), project_title: project?.title ?? null,
  }));
}

export interface OrganizationProfile {
  id: string;
  name: string;
  slug: string;
  status: OrganizationStatus;
  description: string | null;
  website: string | null;
  logo_url: string | null;
  cover_image_url: string | null;
  video_url: string | null;
  photo_urls: string[];
  contact_email: string | null;
  tax_receipt_status: "eligible" | "not_eligible" | "unknown";
  label_granted_at: string | null;
  transparency_score: number | null;
  review_note: string | null;
}

const PROFILE_COLUMNS = "id, name, slug, status, description, website, logo_url, cover_image_url, contact_email, tax_receipt_status, label_granted_at, transparency_score, review_note";

export async function getOrganizationProfile(id: string): Promise<OrganizationProfile | null> {
  await connection();
  const db = createSupabaseAdminClient();
  let { data, error } = await db.from("organizations").select(`${PROFILE_COLUMNS}, video_url, photo_urls`).eq("id", id).maybeSingle();
  if (error?.code === "42703") {
    // Colonnes vidéo/photos pas encore créées (migration 20261221000000) : la fiche reste lisible.
    ({ data, error } = await db.from("organizations").select(PROFILE_COLUMNS).eq("id", id).maybeSingle());
  }
  if (error) console.error("[association] lecture de la fiche :", error.code, error.message);
  if (!data) return null;
  const row = data as unknown as Partial<OrganizationProfile> & Omit<OrganizationProfile, "video_url" | "photo_urls">;
  return { ...row, video_url: row.video_url ?? null, photo_urls: row.photo_urls ?? [] };
}

export interface PublicOrganizationCard {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  cover_image_url: string | null;
  tax_receipt_status: "eligible" | "not_eligible" | "unknown";
}

/** Associations validées (pour « découvrir de nouvelles causes » et les photos des causes soutenues). */
export async function listValidatedOrganizations({ ids, excludeIds = [], limit = 6 }: { ids?: string[]; excludeIds?: string[]; limit?: number }): Promise<PublicOrganizationCard[]> {
  await connection();
  if (ids && ids.length === 0) return [];
  let q = createSupabaseAdminClient().from("organizations")
    .select("id, name, slug, description, logo_url, cover_image_url, tax_receipt_status").eq("status", "validated");
  if (ids) q = q.in("id", ids);
  if (excludeIds.length) q = q.not("id", "in", `(${excludeIds.join(",")})`);
  const { data, error } = await q.order("transparency_score", { ascending: false, nullsFirst: false }).order("name").limit(limit);
  if (error) {
    console.error("[associations]", error.message);
    return [];
  }
  return (data ?? []) as PublicOrganizationCard[];
}
