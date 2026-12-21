import "server-only";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/session";
import { refreshConnectStatus } from "@/lib/stripe/connect";
import { canReceiveTransfers } from "@/lib/stripe/mode";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type { EncashmentStatus } from "./schema";

export interface ProfessionalProfile {
  id: string;
  user_id: string;
  kind: "artist" | "merchant";
  public_name: string;
  legal_name: string | null;
  siret: string | null;
  verification_status: string;
  default_organization_id: string | null;
  default_ngo_share_bps: number;
  default_contribution_cents: number;
  cause_message: string | null;
  stripe_account_id: string | null;
  stripe_details_submitted: boolean;
  stripe_payouts_enabled: boolean;
  stripe_transfers_active: boolean;
  /** Adresse de la boutique, facultative : seulement pour apparaître sur la carte. Absentes avant la migration « carte ». */
  shop_address_line1?: string | null;
  shop_postal_code?: string | null;
  shop_city?: string | null;
}

export interface EncashmentRow {
  id: string;
  kind: "product" | "free_amount";
  title: string;
  description: string | null;
  price_cents: number | null;
  default_organization_id: string | null;
  ngo_share_bps: number;
  contribution_cents: number;
  cause: string | null;
  message: string | null;
  allow_customer_choice: boolean;
  status: EncashmentStatus;
  created_at: string;
  payment_links: { public_id: string; active: boolean }[];
  suggestions: { organization_id: string; position: number }[];
}

export interface OrgOption {
  id: string;
  name: string;
  slug: string;
  tax_receipt_status: "eligible" | "not_eligible" | "unknown";
}

const db = () => createSupabaseAdminClient();

export async function getProfessionalByUser(userId: string): Promise<ProfessionalProfile | null> {
  const { data } = await db().from("professional_profiles").select("*").eq("user_id", userId).maybeSingle();
  return (data ?? null) as ProfessionalProfile | null;
}

/** Espace pro : rôle vérifié + profil existant, sinon redirection vers la création du profil. */
export async function requireProfessional(): Promise<{ userId: string; pro: ProfessionalProfile }> {
  const user = await requireRole("professional");
  const pro = await getProfessionalByUser(user.id);
  if (!pro) redirect("/bienvenue/pro");
  return { userId: user.id, pro };
}

const ENCASHMENT_COLUMNS =
  "id, kind, title, description, price_cents, default_organization_id, ngo_share_bps, contribution_cents, cause, message, " +
  "allow_customer_choice, status, created_at, payment_links(public_id, active), " +
  "suggestions:encashment_suggested_organizations(organization_id, position)";

export async function listMyEncashments(proId: string): Promise<EncashmentRow[]> {
  await connection();
  const { data, error } = await db()
    .from("encashments")
    .select(ENCASHMENT_COLUMNS)
    .eq("professional_id", proId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Encaissements indisponibles : ${error.message}`);
  return (data ?? []) as unknown as EncashmentRow[];
}

export async function getMyEncashment(proId: string, id: string): Promise<EncashmentRow | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await db()
    .from("encashments")
    .select(ENCASHMENT_COLUMNS)
    .eq("professional_id", proId)
    .eq("id", id)
    .maybeSingle();
  return (data ?? null) as unknown as EncashmentRow | null;
}

/** Associations sélectionnables : uniquement les ONG validées (spec §4.3). */
export async function listSelectableOrganizations(): Promise<OrgOption[]> {
  await connection();
  const { data, error } = await db()
    .from("organizations")
    .select("id, name, slug, tax_receipt_status")
    .eq("status", "validated")
    .order("name");
  if (error) throw new Error(`Associations indisponibles : ${error.message}`);
  return (data ?? []) as OrgOption[];
}

export async function areSelectable(ids: string[]): Promise<boolean> {
  if (ids.length === 0) return true;
  const { data } = await db().from("organizations").select("id").in("id", ids).eq("status", "validated");
  return (data ?? []).length === new Set(ids).size;
}

// --- Pages de paiement publiques (seuls des champs publics sont renvoyés) ---

export interface PublicPayment {
  linkId: string;
  encashment: Pick<EncashmentRow, "id" | "kind" | "title" | "description" | "price_cents" | "ngo_share_bps" |
    "contribution_cents" | "cause" | "message" | "allow_customer_choice">;
  professional: { public_name: string; kind: "artist" | "merchant" };
  defaultOrganization: OrgOption | null;
  organizations: OrgOption[];
  /** Montant fixé par le professionnel en magasin (encaissement libre). */
  requestAmountCents: number | null;
  requestExpiresAt: string | null;
  /** Le vendeur a terminé son inscription Stripe : le paiement est possible. */
  paymentsOpen: boolean;
}

/** Données internes nécessaires au paiement, jamais envoyées au navigateur. */
export interface CheckoutTarget {
  payment: PublicPayment;
  encashmentId: string;
  professionalId: string;
  paymentRequestId: string | null;
}

/**
 * Le vendeur peut-il encaisser ? Si la base dit « non » alors qu'un compte Stripe existe,
 * on relit l'état chez Stripe (inscription terminée depuis la dernière visite de /pro/paiements).
 */
async function sellerPaymentsOpen(professionalId: string, pro: {
  stripe_account_id: string | null; stripe_details_submitted: boolean | null; stripe_transfers_active: boolean | null;
}): Promise<boolean> {
  if (!pro.stripe_account_id) return false;
  if (pro.stripe_details_submitted && pro.stripe_transfers_active) return true;
  const fresh = await refreshConnectStatus({ table: "professional_profiles", id: professionalId }, pro.stripe_account_id)
    .catch((err: unknown) => { console.error("[paiement] état Stripe illisible :", err instanceof Error ? err.message : err); return null; });
  return Boolean(fresh && canReceiveTransfers(fresh));
}

async function buildPublicPayment(encashmentId: string, linkId: string, request: { id: string; amount: number; expires: string } | null): Promise<CheckoutTarget | null> {
  const { data: enc, error: encError } = await db()
    .from("encashments")
    .select("id, kind, title, description, price_cents, ngo_share_bps, contribution_cents, cause, message, " +
      "allow_customer_choice, status, default_organization_id, professional_id, " +
      "suggestions:encashment_suggested_organizations(organization_id, position)")
    .eq("id", encashmentId)
    .maybeSingle();
  if (encError) console.error("[paiement] lecture de l'encaissement impossible :", encError.code, encError.message);
  const e = enc as unknown as (EncashmentRow & { professional_id: string }) | null;
  if (!e || e.status !== "active") return null;
  const { data: pro, error: proError } = await db().from("professional_profiles")
    .select("public_name, kind, stripe_account_id, stripe_details_submitted, stripe_transfers_active").eq("id", e.professional_id).single();
  if (proError) console.error("[paiement] lecture du professionnel impossible :", proError.code, proError.message);
  if (!pro) return null;
  const orgIds = [e.default_organization_id, ...e.suggestions.sort((a, b) => a.position - b.position).map((s) => s.organization_id)]
    .filter((x): x is string => Boolean(x));
  const { data: orgs } = orgIds.length
    ? await db().from("organizations").select("id, name, slug, tax_receipt_status").in("id", orgIds).eq("status", "validated")
    : { data: [] as OrgOption[] };
  const byId = new Map((orgs ?? []).map((o) => [o.id, o as OrgOption]));
  const ordered = [...new Set(orgIds)].map((id) => byId.get(id)).filter((o): o is OrgOption => Boolean(o));
  if (ordered.length === 0) {
    console.error("[paiement] aucune association validée pour l'encaissement", e.id);
    return null; // aucune ONG validée : paiement impossible
  }
  const payment: PublicPayment = {
    linkId,
    encashment: {
      id: e.id, kind: e.kind, title: e.title, description: e.description, price_cents: e.price_cents,
      ngo_share_bps: e.ngo_share_bps, contribution_cents: e.contribution_cents, cause: e.cause, message: e.message,
      allow_customer_choice: e.allow_customer_choice,
    },
    professional: { public_name: pro.public_name, kind: pro.kind as "artist" | "merchant" },
    defaultOrganization: byId.get(e.default_organization_id ?? "") ?? ordered[0],
    organizations: e.allow_customer_choice ? ordered : [byId.get(e.default_organization_id ?? "") ?? ordered[0]],
    requestAmountCents: request?.amount ?? null,
    requestExpiresAt: request?.expires ?? null,
    paymentsOpen: await sellerPaymentsOpen(e.professional_id, pro),
  };
  return { payment, encashmentId: e.id, professionalId: e.professional_id, paymentRequestId: request?.id ?? null };
}

export async function getCheckoutTargetByLink(publicId: string): Promise<CheckoutTarget | null> {
  await connection();
  if (!/^[A-Za-z0-9_-]{6,40}$/.test(publicId)) return null;
  const { data: link } = await db().from("payment_links").select("id, encashment_id, active").eq("public_id", publicId).maybeSingle();
  if (!link?.active) return null;
  const p = await buildPublicPayment(link.encashment_id, link.id, null);
  // Un lien d'encaissement libre n'a pas de prix : il faut passer par un montant saisi en magasin.
  if (!p || p.payment.encashment.kind !== "product") return null;
  return p;
}

export async function getPublicPaymentByLink(publicId: string): Promise<PublicPayment | null> {
  return (await getCheckoutTargetByLink(publicId))?.payment ?? null;
}

export async function getCheckoutTargetByRequest(publicId: string): Promise<CheckoutTarget | null> {
  await connection();
  if (!/^[A-Za-z0-9_-]{6,40}$/.test(publicId)) return null;
  const { data: r } = await db()
    .from("payment_requests")
    .select("id, encashment_id, amount_cents, status, expires_at")
    .eq("public_id", publicId)
    .maybeSingle();
  if (!r || r.status !== "open" || new Date(r.expires_at).getTime() < Date.now()) return null;
  return buildPublicPayment(r.encashment_id, r.id, { id: r.id, amount: r.amount_cents, expires: r.expires_at });
}

export async function getPublicPaymentByRequest(publicId: string): Promise<PublicPayment | null> {
  return (await getCheckoutTargetByRequest(publicId))?.payment ?? null;
}

export async function getMyPaymentRequest(proId: string, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await db()
    .from("payment_requests")
    .select("id, public_id, amount_cents, status, expires_at, encashment:encashments!inner(id, title, professional_id, ngo_share_bps, contribution_cents)")
    .eq("id", id)
    .maybeSingle();
  const row = data as unknown as {
    id: string; public_id: string; amount_cents: number; status: string; expires_at: string;
    encashment: { id: string; title: string; professional_id: string; ngo_share_bps: number; contribution_cents: number };
  } | null;
  if (!row || row.encashment.professional_id !== proId) return null;
  return { ...row, expired: new Date(row.expires_at).getTime() < Date.now() };
}
