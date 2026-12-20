"use server";
import { refresh } from "next/cache";
import { fieldErrors } from "@/components/forms/Field";
import { areSelectable, requireProfessional } from "@/lib/encashments/queries";
import { commitmentSchema, profileSchema } from "@/lib/pro-dashboard/settings";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export type SettingsState =
  | { status: "idle" }
  | { status: "error"; message: string; fields?: Record<string, string> }
  | { status: "done"; message: string };

export async function updateProfile(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const { pro } = await requireProfessional();
  const parsed = profileSchema.safeParse({
    publicName: form.get("publicName") ?? "", legalName: form.get("legalName") ?? "", siret: form.get("siret") ?? "",
  });
  if (!parsed.success) return { status: "error", message: "Certains champs sont à corriger.", fields: fieldErrors(parsed.error.issues) };
  const { error } = await createSupabaseAdminClient().from("professional_profiles").update({
    public_name: parsed.data.publicName, legal_name: parsed.data.legalName || null, siret: parsed.data.siret || null,
    updated_at: new Date().toISOString(),
  }).eq("id", pro.id);
  if (error) {
    console.error("[pro paramètres]", error.code, error.message);
    return { status: "error", message: `Enregistrement impossible (erreur ${error.code}). Réessayez dans un instant.` };
  }
  refresh();
  return { status: "done", message: "Profil enregistré." };
}

export async function updateCommitment(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const { pro } = await requireProfessional();
  const parsed = commitmentSchema.safeParse({
    organizationId: form.get("organizationId") ?? "", ngoShareBps: form.get("ngoShare") ?? "",
    contributionCents: form.get("contribution") ?? "", causeMessage: form.get("causeMessage") ?? "",
  });
  if (!parsed.success) return { status: "error", message: "Certains champs sont à corriger.", fields: fieldErrors(parsed.error.issues) };
  const d = parsed.data;
  if (d.organizationId && !(await areSelectable([d.organizationId]))) {
    return { status: "error", message: "Seules les associations vérifiées peuvent être choisies." };
  }
  const { error } = await createSupabaseAdminClient().from("professional_profiles").update({
    default_organization_id: d.organizationId || null, default_ngo_share_bps: d.ngoShareBps,
    default_contribution_cents: d.contributionCents, cause_message: d.causeMessage || null,
    updated_at: new Date().toISOString(),
  }).eq("id", pro.id);
  if (error) {
    console.error("[pro engagement]", error.code, error.message);
    return { status: "error", message: `Enregistrement impossible (erreur ${error.code}). Réessayez dans un instant.` };
  }
  refresh();
  return { status: "done", message: "Engagement enregistré : il sera pré-rempli dans vos prochains liens." };
}
