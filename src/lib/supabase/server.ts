import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getPublicSupabaseEnv, getServiceRoleKey } from "./env";

/** Client Supabase côté serveur, agissant au nom de l'utilisateur connecté (RLS appliquée). */
export async function createSupabaseServerClient() {
  // Lire les cookies en premier : la page devient dynamique (rendue à chaque requête).
  const cookieStore = await cookies();
  const { url, anonKey } = getPublicSupabaseEnv();
  return createServerClient(url, anonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          for (const { name, value, options } of toSet) cookieStore.set(name, value, options);
        } catch {
          // Appelé depuis un composant serveur : le proxy se charge de rafraîchir la session.
        }
      },
    },
  });
}

/** Client administrateur (clé de service). Réservé aux écritures sensibles côté serveur. */
export function createSupabaseAdminClient() {
  const { url } = getPublicSupabaseEnv();
  return createClient(url, getServiceRoleKey(), { auth: { persistSession: false, autoRefreshToken: false } });
}
