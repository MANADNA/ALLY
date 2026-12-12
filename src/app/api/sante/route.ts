import { connection } from "next/server";
import { describeSupabaseEnv } from "@/lib/supabase/diagnostic";

/** Diagnostic public de la configuration : indique seulement si chaque variable est présente. */
export async function GET() {
  await connection();
  return Response.json({ configuration: describeSupabaseEnv(process.env) });
}
