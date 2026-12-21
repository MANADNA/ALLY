"use server";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { isOnboardingPath } from "@/lib/onboarding/steps";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const TARGET = { pro: "/bienvenue/pro", association: "/bienvenue/association", particulier: "/mon-espace" } as const;

/** Choix « Je suis… » : gardé dans le compte pour ne plus être reposé, puis suite du parcours. */
export async function choosePath(form: FormData): Promise<void> {
  const user = await getSessionUser();
  if (!user) redirect("/connexion?suite=/bienvenue");
  const path = form.get("parcours");
  if (!isOnboardingPath(path)) redirect("/bienvenue");
  const { error } = await (await createSupabaseServerClient()).auth.updateUser({ data: { parcours: path } });
  if (error) console.error("[bienvenue] choix non enregistré :", error.status, error.code);
  redirect(TARGET[path]);
}
