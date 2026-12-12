/**
 * État de la configuration, SANS jamais révéler les valeurs des clés.
 * Sert à diagnostiquer une mise en ligne (page /api/sante).
 */
export type EnvState = "présente" | "absente" | "invalide";

export function describeSupabaseEnv(env: Record<string, string | undefined>): Record<string, EnvState> {
  const url = env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  let urlState: EnvState = "absente";
  if (url) {
    try {
      const parsed = new URL(url);
      urlState = parsed.protocol === "https:" || parsed.hostname === "localhost" ? "présente" : "invalide";
    } catch {
      urlState = "invalide";
    }
  }
  const present = (v?: string): EnvState => (v && v.trim() ? "présente" : "absente");
  return {
    NEXT_PUBLIC_SUPABASE_URL: urlState,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: present(env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    SUPABASE_SERVICE_ROLE_KEY: present(env.SUPABASE_SERVICE_ROLE_KEY),
  };
}
