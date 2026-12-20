import { connection } from "next/server";
import { describeSupabaseEnv } from "@/lib/supabase/diagnostic";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { keyKind } from "@/lib/supabase/key-kind";
import { checkStripeSecretKey } from "@/lib/stripe/mode";
import { webhookSecrets } from "@/lib/stripe/webhook";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

/**
 * Diagnostic public de la configuration. N'affiche JAMAIS une clé ni une donnée :
 * seulement la présence des variables, le type de chaque clé et si la base répond.
 */
export async function GET() {
  await connection();
  const result: Record<string, unknown> = {
    configuration: describeSupabaseEnv(process.env),
    type_cle_anon: keyKind(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    type_cle_service: keyKind(process.env.SUPABASE_SERVICE_ROLE_KEY),
    stripe_cle_secrete: describeStripeSecret(),
    stripe_cle_publique: describeStripePublishable(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY),
    stripe_webhook: webhookSecrets(process.env).length > 0 ? "ok" : "absent (STRIPE_WEBHOOK_SECRET)",
    relance_virements: process.env.CRON_SECRET?.trim() ? "activée" : "désactivée (CRON_SECRET facultatif)",
  };
  if (isSupabaseConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const { error } = await createSupabaseAdminClient()
      .from("user_roles")
      .select("role", { count: "exact", head: true });
    result.lecture_des_roles = error ? `erreur ${error.code ?? ""} ${error.message}`.trim() : "ok";
    result.base_etapes = await checkSchema();
  }
  return Response.json(result);
}

function describeStripeSecret(): string {
  const c = checkStripeSecretKey(process.env.STRIPE_SECRET_KEY, process.env.STRIPE_ALLOW_LIVE);
  if (c.ok) return c.mode === "test" ? "ok (mode test)" : "ok (mode réel)";
  return { absente: "absente", format: "format inattendu (doit commencer par sk_test_)", live_interdite: "clé réelle refusée : mettre la clé de test" }[c.reason];
}

function describeStripePublishable(k: string | undefined): string {
  if (!k?.trim()) return "absente (facultative pour l’instant)";
  if (k.trim().startsWith("pk_test_")) return "ok (mode test)";
  if (k.trim().startsWith("pk_live_")) return "clé réelle : mettre la clé de test";
  return "format inattendu (doit commencer par pk_test_)";
}

/** Les mises à jour de la base (migrations) lancées dans Supabase, et ce qui manque. */
async function checkSchema(): Promise<Record<string, string>> {
  const db = createSupabaseAdminClient();
  const probe = async (table: string, columns: string) => {
    // Vraie lecture (0 ligne) : une requête « head » ne renvoie pas toujours l'erreur d'une table absente.
    const { error } = await db.from(table).select(columns).limit(0);
    return error ? `MANQUANTE (${error.code ?? ""} ${error.message})`.trim() : "ok";
  };
  const { count, error } = await db.from("organizations").select("id", { count: "exact", head: true }).eq("status", "validated");
  return {
    etape_3_encaissements: await probe("payment_links", "public_id"),
    etape_4_stripe_20261215000000: await probe("professional_profiles", "stripe_transfers_active"),
    etape_4_sessions_de_paiement: await probe("checkout_sessions", "id"),
    etape_5_webhook_20261220000000: await probe("refunds", "id"),
    associations_validees: error ? `erreur ${error.message}` : String(count ?? 0),
  };
}
