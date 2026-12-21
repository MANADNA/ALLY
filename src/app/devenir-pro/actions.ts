"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fieldErrors } from "@/components/forms/Field";
import { getSessionUser } from "@/lib/auth/session";
import { getProfessionalByUser } from "@/lib/encashments/queries";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export type ProState = { status: "idle" } | { status: "error"; message: string; fields?: Record<string, string> };

const schema = z.object({
  kind: z.enum(["artist", "merchant"], "Choisissez artiste ou commerçant"),
  publicName: z.string().trim().min(2, "Nom trop court").max(80),
  legalName: z.string().trim().max(120),
  siret: z.string().trim().transform((v) => v.replace(/\s/g, ""))
    .refine((v) => v === "" || /^\d{14}$/.test(v), "Le SIRET compte 14 chiffres"),
});

export async function becomeProfessional(_prev: ProState, form: FormData): Promise<ProState> {
  const user = await getSessionUser();
  if (!user) return { status: "error", message: "Connectez-vous d’abord." };
  if (await getProfessionalByUser(user.id)) redirect("/bienvenue/pro");
  const parsed = schema.safeParse({
    kind: form.get("kind"), publicName: form.get("publicName") ?? "",
    legalName: form.get("legalName") ?? "", siret: form.get("siret") ?? "",
  });
  if (!parsed.success) return { status: "error", message: "Certains champs sont à corriger.", fields: fieldErrors(parsed.error.issues) };
  const { error } = await createSupabaseAdminClient().rpc("become_professional", {
    p_user: user.id, p_kind: parsed.data.kind, p_public_name: parsed.data.publicName,
    p_legal_name: parsed.data.legalName, p_siret: parsed.data.siret,
  });
  if (error) {
    console.error("[devenir pro]", error.code, error.message);
    return { status: "error", message: "Le profil n’a pas pu être créé. Réessayez dans un instant." };
  }
  redirect("/bienvenue/pro");
}
