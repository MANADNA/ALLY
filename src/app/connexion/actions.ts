"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { NEXT_PATH_COOKIE, pickNextPath, safeNextPath } from "@/lib/auth/redirect";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type LoginState = { status: "idle" | "sent" | "error"; message?: string };

const emailSchema = z.email();

/**
 * Formulaire de connexion. Deux boutons :
 * - « Se connecter » (mode=password) : email + mot de passe, aucun email envoyé ;
 * - « Recevoir un lien » (mode=link) : lien par email (Supabase limite les envois répétés).
 */
export async function login(prev: LoginState, formData: FormData): Promise<LoginState> {
  return formData.get("mode") === "password" ? signInWithPassword(formData) : sendMagicLink(prev, formData);
}

async function signInWithPassword(formData: FormData): Promise<LoginState> {
  const parsed = emailSchema.safeParse(formData.get("email"));
  const password = formData.get("password");
  if (!parsed.success) return { status: "error", message: "Adresse email invalide." };
  if (typeof password !== "string" || password === "") {
    return { status: "error", message: "Saisissez votre mot de passe, ou demandez un lien par email." };
  }
  if (!isSupabaseConfigured()) {
    return { status: "error", message: "La connexion n’est pas encore configurée sur ce site (voir /api/sante)." };
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email: parsed.data, password });
  if (error) {
    console.error("[connexion] Mot de passe refusé :", error.status, error.code);
    if (error.status === 429) return { status: "error", message: "Trop de tentatives. Patientez quelques minutes." };
    return {
      status: "error",
      message: "Email ou mot de passe incorrect. Pas encore de mot de passe ? Demandez un lien, puis créez-le dans Mon compte.",
    };
  }
  redirect(pickNextPath(formData.get("suite"), null));
}

async function sendMagicLink(_prev: LoginState, formData: FormData): Promise<LoginState> {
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
        return {
          status: "error",
          message: "Trop d’emails envoyés pour le moment. Patientez une heure, ou connectez-vous avec votre mot de passe si vous en avez un.",
        };
      }
      return { status: "error", message: `Envoi impossible (${error.code ?? error.status ?? "erreur inconnue"}).` };
    }
    // Page demandée gardée 1 h : le lien des modèles d'email Natisse ne la transporte pas.
    (await cookies()).set(NEXT_PATH_COOKIE, next, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 3600,
    });
    return { status: "sent" };
  } catch (e) {
    console.error("[connexion] Erreur inattendue :", e);
    return { status: "error", message: "Erreur du serveur. Les détails sont dans les journaux Vercel (Logs)." };
  }
}
