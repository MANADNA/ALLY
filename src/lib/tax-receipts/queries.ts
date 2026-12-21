import "server-only";
import { connection } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { checkDocument, type IssuingState } from "./rules";

/*
 * Lecture et écriture serveur (clé de service) des reçus fiscaux. Chaque fonction est appelée APRÈS
 * la vérification du rôle et du rattachement (membre de l'association, donateur propriétaire du paiement, admin).
 */

export interface TaxReceipt {
  id: string;
  organization_id: string;
  transaction_id: string;
  donor_user_id: string | null;
  receipt_number: string;
  amount_cents: number;
  donation_date: string;
  donor_name: string;
  donor_address_line1: string;
  donor_postal_code: string;
  donor_city: string;
  donor_country: string;
  donor_email: string | null;
  org_name: string;
  org_address: string;
  org_siren: string | null;
  org_rna: string | null;
  org_object: string;
  org_kind: string;
  org_kind_detail: string | null;
  signatory_name: string;
  signatory_title: string;
  issued_at: string;
  cancelled_at: string | null;
  cancel_reason: string | null;
}

export interface TaxReceiptSettings extends IssuingState {
  id: string;
  tax_receipt_org_kind: string | null;
  tax_receipt_org_kind_detail: string | null;
  tax_receipt_object: string | null;
  tax_receipt_signatory_name: string | null;
  tax_receipt_signatory_title: string | null;
  tax_receipt_document_path: string | null;
  tax_receipt_proof_path: string | null;
  address_line1: string | null;
  postal_code: string | null;
  city: string | null;
}

const SETTINGS_COLUMNS =
  "id, tax_receipt_status, tax_receipt_mandate_at, tax_receipt_org_kind, tax_receipt_org_kind_detail, tax_receipt_object, " +
  "tax_receipt_signatory_name, tax_receipt_signatory_title, tax_receipt_document_path, tax_receipt_proof_path, address_line1, postal_code, city";

/** Colonnes pas encore créées (migration 20261221010000 non appliquée) : la page reste lisible. */
const missingColumn = (e: { code?: string } | null) => e?.code === "42703" || e?.code === "42P01" || e?.code === "PGRST205";

export async function getTaxReceiptSettings(orgId: string): Promise<TaxReceiptSettings | null> {
  await connection();
  const { data, error } = await createSupabaseAdminClient().from("organizations").select(SETTINGS_COLUMNS).eq("id", orgId).maybeSingle();
  if (error) {
    if (!missingColumn(error)) console.error("[reçus fiscaux] réglages :", error.code, error.message);
    return null;
  }
  return data as unknown as TaxReceiptSettings | null;
}

/** État d'émission de plusieurs associations (pour l'espace du donateur). */
export async function getIssuingStates(orgIds: string[]): Promise<Map<string, IssuingState>> {
  await connection();
  const ids = [...new Set(orgIds)];
  if (ids.length === 0) return new Map();
  const { data, error } = await createSupabaseAdminClient().from("organizations")
    .select("id, tax_receipt_status, tax_receipt_mandate_at").in("id", ids);
  if (error) {
    if (!missingColumn(error)) console.error("[reçus fiscaux] associations :", error.code, error.message);
    return new Map();
  }
  return new Map(((data ?? []) as unknown as (IssuingState & { id: string })[]).map((o) => [o.id, o]));
}

export async function listOrganizationReceipts(orgId: string): Promise<TaxReceipt[]> {
  await connection();
  const { data, error } = await createSupabaseAdminClient().from("tax_receipts").select("*")
    .eq("organization_id", orgId).order("issued_at", { ascending: false }).limit(2000);
  if (error) {
    if (!missingColumn(error)) console.error("[reçus fiscaux] liste :", error.code, error.message);
    return [];
  }
  return (data ?? []) as TaxReceipt[];
}

/** Reçus des paiements donnés (déjà filtrés par propriétaire). */
export async function listReceiptsForTransactions(transactionIds: string[]): Promise<Map<string, TaxReceipt>> {
  await connection();
  if (transactionIds.length === 0) return new Map();
  const { data, error } = await createSupabaseAdminClient().from("tax_receipts").select("*").in("transaction_id", transactionIds);
  if (error) {
    if (!missingColumn(error)) console.error("[reçus fiscaux] donateur :", error.code, error.message);
    return new Map();
  }
  return new Map(((data ?? []) as TaxReceipt[]).map((r) => [r.transaction_id, r]));
}

/** Dernière identité saisie par ce donateur, pour pré-remplir le formulaire suivant. */
export async function lastDonorIdentity(userId: string): Promise<Pick<TaxReceipt, "donor_name" | "donor_address_line1" | "donor_postal_code" | "donor_city" | "donor_country"> | null> {
  await connection();
  const { data, error } = await createSupabaseAdminClient().from("tax_receipts")
    .select("donor_name, donor_address_line1, donor_postal_code, donor_city, donor_country")
    .eq("donor_user_id", userId).order("issued_at", { ascending: false }).limit(1).maybeSingle();
  if (error) return null;
  return data;
}

export async function issueTaxReceipt(args: {
  transactionId: string; userId: string; email: string | null;
  donorName: string; addressLine1: string; postalCode: string; city: string; country: string;
}): Promise<{ ok: true; id: string } | { ok: false; message: string }> {
  const { data, error } = await createSupabaseAdminClient().rpc("issue_tax_receipt", {
    p_transaction: args.transactionId, p_user: args.userId, p_donor_name: args.donorName, p_address_line1: args.addressLine1,
    p_postal_code: args.postalCode, p_city: args.city, p_country: args.country, p_email: args.email ?? "",
  });
  if (error) {
    console.error("[reçus fiscaux] émission :", error.code, error.message);
    return { ok: false, message: error.code === "P0001" ? error.message : "Le reçu n’a pas pu être émis. Réessayez dans un instant." };
  }
  return { ok: true, id: String(data) };
}

const DOC_BUCKET = "justificatifs";
const DOC_EXT: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" };

/** Envoie le document justificatif dans l'espace PRIVÉ et renvoie son chemin. */
export async function uploadTaxDocument(file: File, orgId: string): Promise<{ ok: true; path: string } | { ok: false; message: string }> {
  const check = checkDocument(file);
  if (!check.ok) return check;
  const path = `organizations/${orgId}/${crypto.randomUUID()}.${DOC_EXT[file.type] ?? "pdf"}`;
  const { error } = await createSupabaseAdminClient().storage.from(DOC_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (error) {
    console.error("[reçus fiscaux] document :", error.message);
    return { ok: false, message: "Le document n’a pas pu être enregistré. Réessayez dans un instant." };
  }
  return { ok: true, path };
}

/** Lien temporaire (10 minutes) vers un document privé, pour l'équipe. */
export async function signedDocumentUrl(path: string | null): Promise<string | null> {
  if (!path || !path.startsWith("organizations/")) return null;
  const { data, error } = await createSupabaseAdminClient().storage.from(DOC_BUCKET).createSignedUrl(path, 600);
  if (error) return null;
  return data.signedUrl;
}

/** Associations qui ont mandaté la plateforme et attendent la vérification de l'équipe. */
export async function listPendingTaxRequests(): Promise<{ id: string; name: string; tax_receipt_mandate_at: string }[]> {
  await connection();
  const { data, error } = await createSupabaseAdminClient().from("organizations")
    .select("id, name, tax_receipt_mandate_at").not("tax_receipt_mandate_at", "is", null).eq("tax_receipt_status", "unknown")
    .order("tax_receipt_mandate_at").limit(200);
  if (error) {
    if (!missingColumn(error)) console.error("[reçus fiscaux] demandes :", error.code, error.message);
    return [];
  }
  return (data ?? []) as { id: string; name: string; tax_receipt_mandate_at: string }[];
}
