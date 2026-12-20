import "server-only";
import { connection } from "next/server";
import { escapeLike } from "@/lib/organizations/library";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { mergeContributions, type Contribution, type ContributionStatus, type PayoutStatus } from "./aggregate";

/*
 * Lecture serveur (clé de service) des contributions. Chaque fonction est appelée APRÈS la vérification
 * du rôle et du rattachement (association de l'utilisateur, ou compte connecté du particulier).
 */

const RELATIONS =
  "organization:organizations(name, slug, tax_receipt_status), " +
  "professional:professional_profiles(public_name, kind), " +
  "encashment:encashments(title)";
const CHECKOUT_COLUMNS =
  "id, created_at, completed_at, price_cents, gross_cents, ngo_total_cents, free_donation_cents, professional_contribution_cents, " +
  "platform_tip_cents, organization_id, professional_id, encashment_id, donor_email, customer_user_id, stripe_checkout_session_id, " + RELATIONS;
const TRANSACTION_COLUMNS =
  "id, created_at, succeeded_at, status, price_cents, gross_cents, ngo_total_cents, free_donation_cents, professional_contribution_cents, " +
  "platform_tip_cents, organization_id, professional_id, encashment_id, donor_email, stripe_checkout_session_id, " + RELATIONS;
const KEPT_TRANSACTION_STATUSES = ["succeeded", "partially_refunded", "refunded", "disputed"];

interface Row {
  id: string;
  created_at: string;
  completed_at?: string | null;
  succeeded_at?: string | null;
  status?: string;
  price_cents: number;
  gross_cents: number;
  ngo_total_cents: number;
  free_donation_cents: number;
  professional_contribution_cents: number;
  platform_tip_cents: number;
  organization_id: string;
  professional_id: string;
  encashment_id: string;
  donor_email: string | null;
  customer_user_id?: string | null;
  stripe_checkout_session_id: string | null;
  organization: { name: string; slug: string; tax_receipt_status: Contribution["organizationTaxReceipt"] } | null;
  professional: { public_name: string; kind: "artist" | "merchant" } | null;
  encashment: { title: string } | null;
}

function toContribution(r: Row, source: Contribution["source"]): Contribution {
  return {
    id: r.id,
    source,
    checkoutSessionRef: r.stripe_checkout_session_id,
    createdAt: (source === "transaction" ? r.succeeded_at : r.completed_at) ?? r.created_at,
    status: (source === "transaction" ? r.status : "confirmed") as ContributionStatus,
    grossCents: Number(r.gross_cents),
    priceCents: Number(r.price_cents),
    ngoTotalCents: Number(r.ngo_total_cents),
    freeDonationCents: Number(r.free_donation_cents),
    professionalContributionCents: Number(r.professional_contribution_cents),
    platformTipCents: Number(r.platform_tip_cents),
    organizationId: r.organization_id,
    organizationName: r.organization?.name ?? "Association",
    organizationSlug: r.organization?.slug ?? null,
    organizationTaxReceipt: r.organization?.tax_receipt_status ?? "unknown",
    professionalId: r.professional_id,
    professionalName: r.professional?.public_name ?? "Vendeur",
    professionalKind: r.professional?.kind ?? null,
    encashmentId: r.encashment_id,
    encashmentTitle: r.encashment?.title ?? "Paiement",
    donorKey: r.customer_user_id ? `compte:${r.customer_user_id}` : r.donor_email ? `email:${r.donor_email.toLowerCase()}` : null,
  };
}

function rows(data: unknown, error: { message: string } | null, what: string): Row[] {
  if (error) {
    console.error(`[contributions] ${what} :`, error.message);
    return [];
  }
  return (data ?? []) as Row[];
}

/** Tous les paiements dont une part revient à cette association. */
export async function listOrganizationContributions(organizationId: string): Promise<Contribution[]> {
  await connection();
  const db = createSupabaseAdminClient();
  const [tx, ck] = await Promise.all([
    db.from("transactions").select(TRANSACTION_COLUMNS).eq("organization_id", organizationId)
      .in("status", KEPT_TRANSACTION_STATUSES).order("created_at", { ascending: false }).limit(2000),
    db.from("checkout_sessions").select(CHECKOUT_COLUMNS).eq("organization_id", organizationId)
      .eq("status", "completed").order("created_at", { ascending: false }).limit(2000),
  ]);
  return mergeContributions(
    rows(tx.data, tx.error, "transactions").map((r) => toContribution(r, "transaction")),
    rows(ck.data, ck.error, "paiements").map((r) => toContribution(r, "checkout")),
  );
}

/**
 * Paiements d'un particulier : faits connecté à son compte, ou avec son adresse email (vérifiée par la connexion)
 * saisie pour le reçu.
 */
export async function listCustomerContributions(user: { id: string; email: string | null }): Promise<Contribution[]> {
  await connection();
  const db = createSupabaseAdminClient();
  const [byAccount, byEmail] = await Promise.all([
    db.from("checkout_sessions").select(CHECKOUT_COLUMNS).eq("customer_user_id", user.id).eq("status", "completed").limit(1000),
    user.email
      ? db.from("checkout_sessions").select(CHECKOUT_COLUMNS).ilike("donor_email", escapeLike(user.email)).eq("status", "completed").limit(1000)
      : Promise.resolve({ data: [], error: null }),
  ]);
  const checkouts = new Map<string, Row>();
  for (const r of [...rows(byAccount.data, byAccount.error, "paiements"), ...rows(byEmail.data, byEmail.error, "paiements")]) checkouts.set(r.id, r);
  const refs = [...checkouts.values()].map((r) => r.stripe_checkout_session_id).filter((s): s is string => Boolean(s));
  let transactions: Contribution[] = [];
  if (refs.length) {
    const tx = await db.from("transactions").select(TRANSACTION_COLUMNS).in("stripe_checkout_session_id", refs).in("status", KEPT_TRANSACTION_STATUSES);
    transactions = rows(tx.data, tx.error, "transactions").map((r) => ({ ...toContribution(r, "transaction"), donorKey: `compte:${user.id}` }));
  }
  return mergeContributions(transactions, [...checkouts.values()].map((r) => ({ ...toContribution(r, "checkout"), donorKey: `compte:${user.id}` })));
}

export interface OrganizationPayout {
  id: string;
  amountCents: number;
  status: PayoutStatus;
  stripeTransferId: string | null;
  createdAt: string;
  transactionId: string;
  encashmentTitle: string;
  professionalName: string;
}

/** Virements de la plateforme vers l'association (créés à l'étape 5). */
export async function listOrganizationPayouts(organizationId: string): Promise<OrganizationPayout[]> {
  await connection();
  const { data, error } = await createSupabaseAdminClient().from("payouts")
    .select("id, amount_cents, status, stripe_transfer_id, created_at, transaction_id, transaction:transactions(encashment:encashments(title), professional:professional_profiles(public_name))")
    .eq("organization_id", organizationId).eq("recipient_type", "organization")
    .order("created_at", { ascending: false }).limit(1000);
  if (error) {
    console.error("[contributions] virements :", error.message);
    return [];
  }
  type P = { id: string; amount_cents: number; status: OrganizationPayout["status"]; stripe_transfer_id: string | null; created_at: string; transaction_id: string;
    transaction: { encashment: { title: string } | null; professional: { public_name: string } | null } | null };
  return ((data ?? []) as unknown as P[]).map((p) => ({
    id: p.id, amountCents: Number(p.amount_cents), status: p.status, stripeTransferId: p.stripe_transfer_id, createdAt: p.created_at,
    transactionId: p.transaction_id, encashmentTitle: p.transaction?.encashment?.title ?? "Paiement",
    professionalName: p.transaction?.professional?.public_name ?? "Vendeur",
  }));
}
