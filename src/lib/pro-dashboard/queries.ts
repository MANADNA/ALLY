import "server-only";
import { connection } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { mergeSales, parseSaleKey, type CheckoutRow, type Sale, type TransactionRow } from "./sales";

const db = () => createSupabaseAdminClient();

const AMOUNTS =
  "gross_cents, price_cents, ngo_share_bps, free_donation_cents, professional_contribution_cents, ngo_total_cents, " +
  "platform_tip_cents, professional_net_cents, organization_id, encashment:encashments(title), organization:organizations(name)";

/**
 * Toutes les ventes d'un professionnel. Lecture côté serveur, filtrée sur SON identifiant
 * (obtenu par requireProfessional), jamais sur un paramètre venu du navigateur.
 */
export async function listMySales(proId: string): Promise<Sale[]> {
  await connection();
  const [tx, cs] = await Promise.all([
    db().from("transactions")
      .select(`id, status, created_at, succeeded_at, stripe_checkout_session_id, ${AMOUNTS}`)
      .eq("professional_id", proId).order("created_at", { ascending: false }).limit(5000),
    db().from("checkout_sessions")
      .select(`id, created_at, completed_at, stripe_checkout_session_id, ${AMOUNTS}`)
      .eq("professional_id", proId).eq("status", "completed").order("created_at", { ascending: false }).limit(5000),
  ]);
  if (tx.error) console.error("[pro] transactions illisibles :", tx.error.code, tx.error.message);
  if (cs.error) console.error("[pro] sessions de paiement illisibles :", cs.error.code, cs.error.message);
  return mergeSales((tx.data ?? []) as unknown as TransactionRow[], (cs.data ?? []) as unknown as CheckoutRow[]);
}

export async function getMySale(proId: string, key: string): Promise<Sale | null> {
  const ref = parseSaleKey(key);
  if (!ref) return null;
  const sales = await listMySales(proId);
  return sales.find((s) => s.key === `${ref.table === "transactions" ? "t" : "c"}-${ref.id}`) ?? null;
}

export interface PayoutRow {
  id: string;
  transaction_id: string;
  recipient_type: "professional" | "organization";
  amount_cents: number;
  status: "pending" | "in_transit" | "paid" | "failed" | "canceled";
  created_at: string;
  organization: { name: string } | null;
}

/** Versements (vers le pro et vers les associations) liés aux transactions de ce professionnel. */
export async function listMyPayouts(proId: string): Promise<PayoutRow[]> {
  await connection();
  const { data, error } = await db().from("payouts")
    .select("id, transaction_id, recipient_type, amount_cents, status, created_at, organization:organizations(name), transaction:transactions!inner(professional_id)")
    .eq("transaction.professional_id", proId)
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) {
    console.error("[pro] versements illisibles :", error.code, error.message);
    return [];
  }
  return (data ?? []) as unknown as PayoutRow[];
}

export const PAYOUT_STATUS_LABELS: Record<PayoutRow["status"], string> = {
  pending: "Programmé",
  in_transit: "En cours",
  paid: "Versé",
  failed: "Échec",
  canceled: "Annulé",
};

export interface OrgCard {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  tax_receipt_status: "eligible" | "not_eligible" | "unknown";
}

/** Fiches publiques des associations soutenues (pour les liens vers leur page de transparence). */
export async function listOrganizationsByIds(ids: string[]): Promise<Map<string, OrgCard>> {
  if (ids.length === 0) return new Map();
  const { data, error } = await db().from("organizations")
    .select("id, name, slug, description, logo_url, tax_receipt_status").in("id", ids);
  if (error) console.error("[pro] associations illisibles :", error.code, error.message);
  return new Map(((data ?? []) as OrgCard[]).map((o) => [o.id, o]));
}
