"use server";
import { cookies, headers } from "next/headers";
import { z } from "zod";
import { NEXT_PATH_COOKIE, safeNextPath } from "@/lib/auth/redirect";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type LoginState = { status: "idle" | "sent" | "error"; message?: string };

const emailSchema = z.email();

/** Connexion sans mot de passe : un lien est envoyé par email (Supabase limite les envois répétés). */
export async function sendMagicLink(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) return { status: "error", message: "Adresse email invalide." };
  if (!isSupabaseConfigured()) {
    return { status: "error", message: "La connexion n’est pas encore configurée sur ce site (voir /api/sante)." };
  }
  try {
    const origin = (await headers()).get("origin") ?? "";
    const next = safeNextPath(formData.get("suite"));
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithOtp({
      email: parsed.data,
      options: {
        emailRedirectTo: `${origin}/auth/callback?suite=${encodeURIComponent(next)}`,
      },
    });
    if (error) {
      console.error("[connexion] Supabase a refusé l'envoi :", error.status, error.code, error.message);
      if (error.status === 429) {
        return { status: "error", message: "Trop de demandes. Patientez quelques minutes avant de réessayer." };
      }
      return { status: "error", message: `Envoi impossible (${error.code ?? error.status ?? "erreur inconnue"}).` };
    }
    // Page demandée gardée 1 h : le lien des modèles d'email Natisse ne la transporte pas.
    (await cookies()).set(NEXT_PATH_COOKIE, next, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 3600 });
    return { status: "sent" };
  } catch (e) {
    console.error("[connexion] Erreur inattendue :", e);
    return { status: "error", message: "Erreur du serveur. Les détails sont dans les journaux Vercel (Logs)." };
  }
}
