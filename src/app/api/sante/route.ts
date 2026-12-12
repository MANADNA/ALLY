import { connection } from "next/server";
import { describeSupabaseEnv } from "@/lib/supabase/diagnostic";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { keyKind } from "@/lib/supabase/key-kind";
import { checkStripeSecretKey } from "@/lib/stripe/mode";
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
  };
  if (isSupabaseConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const { error } = await createSupabaseAdminClient()
      .from("user_roles")
      .select("role", { count: "exact", head: true });
    result.lecture_des_roles = error ? `erreur ${error.code ?? ""} ${error.message}`.trim() : "ok";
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
