import "server-only";
import { connection } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { escapeLike, type LibraryQuery } from "./library";
import type { OrganizationStatus } from "./status";

export interface Category {
  id: number;
  slug: string;
  name: string;
}

export interface OrganizationSummary {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  website: string | null;
  tax_receipt_status: "eligible" | "not_eligible" | "unknown";
  transparency_score: number | null;
  label_granted_at: string | null;
  is_sample: boolean;
  categories: { category_id: number; is_primary: boolean }[];
}

export interface OrganizationForReview extends OrganizationSummary {
  status: OrganizationStatus;
  siren: string | null;
  rna: string | null;
  contact_email: string | null;
  claims_tax_receipts: boolean;
  tax_receipt_proof_path: string | null;
  review_note: string | null;
  created_at: string;
  validated_at: string | null;
}

const SUMMARY_COLUMNS =
  "id, name, slug, description, logo_url, website, tax_receipt_status, transparency_score, label_granted_at, is_sample, " +
  "categories:organization_category_links(category_id, is_primary)";

export async function listCategories(): Promise<Category[]> {
  await connection();
  if (!isSupabaseConfigured()) return [];
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("organization_categories").select("id, slug, name").order("position");
  if (error) throw new Error(`Rubriques indisponibles : ${error.message}`);
  return data ?? [];
}

/** Bibliothèque publique : uniquement les ONG validées (filtré aussi par la RLS). */
export async function listPublicOrganizations(query: LibraryQuery, categories: Category[]): Promise<OrganizationSummary[]> {
  await connection();
  if (!isSupabaseConfigured()) return [];
  const supabase = await createSupabaseServerClient();
  let request = supabase.from("organizations").select(SUMMARY_COLUMNS).eq("status", "validated");
  if (query.search) request = request.ilike("name", `%${escapeLike(query.search)}%`);
  if (query.category) {
    const cat = categories.find((c) => c.slug === query.category);
    if (!cat) return [];
    const { data: links } = await supabase
      .from("organization_category_links")
      .select("organization_id")
      .eq("category_id", cat.id);
    const ids = (links ?? []).map((l) => l.organization_id);
    if (ids.length === 0) return [];
    request = request.in("id", ids);
  }
  request =
    query.sort === "nom"
      ? request.order("name")
      : query.sort === "recentes"
        ? request.order("validated_at", { ascending: false, nullsFirst: false })
        : request.order("transparency_score", { ascending: false, nullsFirst: false }).order("name");
  const { data, error } = await request.limit(200);
  if (error) throw new Error(`Bibliothèque indisponible : ${error.message}`);
  return (data ?? []) as unknown as OrganizationSummary[];
}

export async function getPublicOrganization(slug: string): Promise<OrganizationSummary | null> {
  await connection();
  if (!isSupabaseConfigured()) return null;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("organizations")
    .select(SUMMARY_COLUMNS)
    .eq("slug", slug)
    .eq("status", "validated")
    .maybeSingle();
  return (data ?? null) as unknown as OrganizationSummary | null;
}

const REVIEW_COLUMNS =
  SUMMARY_COLUMNS +
  ", status, siren, rna, contact_email, claims_tax_receipts, tax_receipt_proof_path, review_note, created_at, validated_at";

/** Administration : toutes les ONG, à appeler uniquement après requireRole("admin"). */
export async function listOrganizationsForReview(): Promise<OrganizationForReview[]> {
  await connection();
  const { data, error } = await createSupabaseAdminClient()
    .from("organizations")
    .select(REVIEW_COLUMNS)
    .order("created_at", { ascending: true });
  if (error) throw new Error(`Liste des ONG indisponible : ${error.message}`);
  return (data ?? []) as unknown as OrganizationForReview[];
}

export async function getOrganizationForReview(id: string): Promise<OrganizationForReview | null> {
  await connection();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await createSupabaseAdminClient().from("organizations").select(REVIEW_COLUMNS).eq("id", id).maybeSingle();
  return (data ?? null) as unknown as OrganizationForReview | null;
}

export interface AuditEntryRow {
  id: number;
  action: string;
  created_at: string;
  after: { note?: string; status?: string } | null;
}

export async function listOrganizationHistory(id: string): Promise<AuditEntryRow[]> {
  const { data } = await createSupabaseAdminClient()
    .from("audit_log")
    .select("id, action, created_at, after")
    .eq("entity_type", "organization")
    .eq("entity_id", id)
    .order("created_at", { ascending: false })
    .limit(50);
  return (data ?? []) as AuditEntryRow[];
}

export interface MyOrganization {
  id: string;
  name: string;
  status: OrganizationStatus;
  stripe_account_id: string | null;
  stripe_details_submitted: boolean;
  stripe_payouts_enabled: boolean;
  stripe_transfers_active: boolean;
}

/** Association dont l'utilisateur est membre (la première, en V1 un membre gère une seule ONG). */
export async function getMyOrganization(userId: string): Promise<MyOrganization | null> {
  const { data } = await createSupabaseAdminClient()
    .from("organization_members")
    .select("organization:organizations!inner(id, name, status, stripe_account_id, stripe_details_submitted, stripe_payouts_enabled, stripe_transfers_active)")
    .eq("user_id", userId)
    .limit(1)
    .maybeSingle();
  return ((data as unknown as { organization: MyOrganization } | null)?.organization) ?? null;
}

export interface OrganizationForStripe extends MyOrganization {
  slug: string;
  siren: string | null;
  website: string | null;
  contact_email: string | null;
  address_line1: string | null;
  postal_code: string | null;
  city: string | null;
}

/** Association du membre, avec ce qu'il faut pour pré-remplir son compte Stripe. */
export async function getOrganizationForStripe(userId: string): Promise<OrganizationForStripe | null> {
  const { data } = await createSupabaseAdminClient()
    .from("organization_members")
    .select("organization:organizations!inner(id, name, slug, status, siren, website, contact_email, address_line1, postal_code, city, " +
      "stripe_account_id, stripe_details_submitted, stripe_payouts_enabled, stripe_transfers_active)")
    .eq("user_id", userId)
    .limit(1)
    .maybeSingle();
  return ((data as unknown as { organization: OrganizationForStripe } | null)?.organization) ?? null;
}
