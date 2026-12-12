import { connection } from "next/server";
import { describeSupabaseEnv } from "@/lib/supabase/diagnostic";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { keyKind } from "@/lib/supabase/key-kind";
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
  };
  if (isSupabaseConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const { error } = await createSupabaseAdminClient()
      .from("user_roles")
      .select("role", { count: "exact", head: true });
    result.lecture_des_roles = error ? `erreur ${error.code ?? ""} ${error.message}`.trim() : "ok";
  }
  return Response.json(result);
}
