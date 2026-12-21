"use server";
import { refresh } from "next/cache";
import { fieldErrors } from "@/components/forms/Field";
import { areSelectable, requireProfessional } from "@/lib/encashments/queries";
import { commitmentSchema, profileSchema } from "@/lib/pro-dashboard/settings";
import { geocodeAddress } from "@/lib/geo/geocode";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export type SettingsState =
  | { status: "idle" }
  | { status: "error"; message: string; fields?: Record<string, string> }
  | { status: "done"; message: string };

export async function updateProfile(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const { pro } = await requireProfessional();
  const parsed = profileSchema.safeParse({
    publicName: form.get("publicName") ?? "", legalName: form.get("legalName") ?? "", siret: form.get("siret") ?? "",
    shopAddressLine1: form.get("shopAddressLine1") ?? "", shopPostalCode: form.get("shopPostalCode") ?? "",
    shopCity: form.get("shopCity") ?? "",
  });
  if (!parsed.success) return { status: "error", message: "Certains champs sont à corriger.", fields: fieldErrors(parsed.error.issues) };
  const d = parsed.data;
  // Champs absents du formulaire (carte masquée) : on ne touche pas à l'adresse déjà enregistrée.
  const withShop = form.has("shopCity");
  // Sans ville ni code postal, la boutique n'apparaît pas sur la carte.
  const coords = !withShop ? null : await geocodeAddress({ line1: d.shopAddressLine1, postalCode: d.shopPostalCode, city: d.shopCity });
  const { error } = await createSupabaseAdminClient().from("professional_profiles").update({
    public_name: d.publicName, legal_name: d.legalName || null, siret: d.siret || null,
    ...(withShop ? {
      shop_address_line1: d.shopAddressLine1 || null, shop_postal_code: d.shopPostalCode || null, shop_city: d.shopCity || null,
      latitude: coords?.latitude ?? null, longitude: coords?.longitude ?? null,
    } : {}),
    updated_at: new Date().toISOString(),
  }).eq("id", pro.id);
  if (error) {
    console.error("[pro paramètres]", error.code, error.message);
    return { status: "error", message: `Enregistrement impossible (erreur ${error.code}). Réessayez dans un instant.` };
  }
  refresh();
  const where = withShop && (d.shopCity || d.shopPostalCode);
  return {
    status: "done",
    message: !where ? "Profil enregistré." : coords ? "Profil enregistré. Votre boutique apparaît sur la carte."
      : "Profil enregistré, mais l’adresse n’a pas été trouvée : vérifiez-la pour apparaître sur la carte.",
  };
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
