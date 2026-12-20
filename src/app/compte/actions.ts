"use server";
import { passwordProblem } from "@/lib/auth/password";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type PasswordState = { status: "idle" | "saved" | "error"; message?: string };

/** Crée ou change le mot de passe de l'utilisateur connecté : plus besoin d'email pour se connecter. */
export async function setPassword(_prev: PasswordState, formData: FormData): Promise<PasswordState> {
  const password = formData.get("password");
  const problem = passwordProblem(password, formData.get("confirmation"));
  if (problem) return { status: "error", message: problem };
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return { status: "error", message: "Vous n’êtes plus connecté. Reconnectez-vous." };
  const { error } = await supabase.auth.updateUser({ password: password as string });
  if (error) {
    console.error("[compte] Mot de passe refusé :", error.status, error.code, error.message);
    if (error.code === "same_password") return { status: "error", message: "C’est déjà votre mot de passe actuel." };
    if (error.code === "weak_password") return { status: "error", message: "Mot de passe trop simple. Choisissez-en un plus long." };
    return { status: "error", message: `Enregistrement impossible (${error.code ?? error.status ?? "erreur inconnue"}).` };
  }
  return { status: "saved" };
}
