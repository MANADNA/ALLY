import { NextResponse, type NextRequest } from "next/server";
import { NEXT_PATH_COOKIE, parseEmailLinkType, pickNextPath } from "@/lib/auth/redirect";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Retour du lien de connexion envoyé par email. Deux formes de lien :
 * - `token_hash` + `type` (modèles d'email Natisse) : fonctionne dans n'importe quel
 *   navigateur, même si le lien est ouvert sur un autre appareil ou dans l'application mail ;
 * - `code` (lien Supabase par défaut) : ne fonctionne que dans le navigateur qui a demandé le lien.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const tokenHash = params.get("token_hash");
  const type = parseEmailLinkType(params.get("type"));
  const code = params.get("code");

  let ok = false;
  if (tokenHash && type) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (error) console.error("[connexion] Lien refusé (token_hash) :", error.status, error.code, error.message);
    ok = !error;
  } else if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) console.error("[connexion] Lien refusé (code) :", error.status, error.code, error.message);
    ok = !error;
  }

  if (!ok) return NextResponse.redirect(new URL("/connexion?erreur=lien", request.url));
  const next = pickNextPath(params.get("suite"), request.cookies.get(NEXT_PATH_COOKIE)?.value);
  const response = NextResponse.redirect(new URL(next, request.url));
  response.cookies.delete(NEXT_PATH_COOKIE);
  return response;
}
