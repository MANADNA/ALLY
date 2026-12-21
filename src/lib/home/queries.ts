import "server-only";
import { connection } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

/** Exemple réel de paiement, sans aucune donnée sur le client. */
export interface PaymentExample {
  id: string;
  grossCents: number;
  ngoTotalCents: number;
  professionalName: string;
  organizationName: string;
  organizationSlug: string | null;
}

/** Derniers paiements réussis, pour montrer concrètement la part reversée. */
export async function listPaymentExamples(limit = 6): Promise<PaymentExample[]> {
  await connection();
  if (!isSupabaseConfigured()) return [];
  const { data, error } = await createSupabaseAdminClient()
    .from("checkout_sessions")
    .select("id, gross_cents, ngo_total_cents, organization:organizations(name, slug), professional:professional_profiles(public_name)")
    .eq("status", "completed")
    .gt("ngo_total_cents", 0)
    .order("completed_at", { ascending: false, nullsFirst: false })
    .limit(limit);
  if (error) {
    console.error("[accueil] exemples :", error.message);
    return [];
  }
  type Row = {
    id: string;
    gross_cents: number;
    ngo_total_cents: number;
    organization: { name: string; slug: string } | null;
    professional: { public_name: string } | null;
  };
  return ((data ?? []) as unknown as Row[]).map((r) => ({
    id: r.id,
    grossCents: Number(r.gross_cents),
    ngoTotalCents: Number(r.ngo_total_cents),
    professionalName: r.professional?.public_name ?? "Un commerçant",
    organizationName: r.organization?.name ?? "une association",
    organizationSlug: r.organization?.slug ?? null,
  }));
}
