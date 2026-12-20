import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { areaForPath } from "@/lib/auth/roles";

/**
 * S'exécute avant chaque page : rafraîchit la session Supabase et renvoie vers
 * la connexion si un espace protégé est demandé sans être connecté.
 * Le contrôle du RÔLE est fait côté serveur dans chaque espace (requireRole).
 */
export async function proxy(request: NextRequest) {
  // Si Supabase refuse l'adresse de retour demandée, il renvoie le lien vers l'accueil
  // (Site URL) avec le code : on le fait suivre vers la page qui termine la connexion.
  const { pathname, searchParams } = request.nextUrl;
  if (pathname === "/" && (searchParams.has("code") || searchParams.has("token_hash"))) {
    const callback = request.nextUrl.clone();
    callback.pathname = "/auth/callback";
    return NextResponse.redirect(callback);
  }

  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const area = areaForPath(request.nextUrl.pathname);

  if (!url || !anonKey) {
    // Supabase pas encore configuré : les espaces protégés restent fermés.
    return area ? NextResponse.redirect(new URL("/connexion", request.url)) : response;
  }

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        for (const { name, value } of toSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of toSet) response.cookies.set(name, value, options);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  if (area && !data?.claims?.sub) {
    const login = new URL("/connexion", request.url);
    login.searchParams.set("suite", request.nextUrl.pathname);
    return NextResponse.redirect(login);
  }
  return response;
}

export const config = {
  matcher: ["/((?!api/stripe/|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
