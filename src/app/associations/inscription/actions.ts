"use server";
import { geocodeAddress } from "@/lib/geo/geocode";
import { redirect } from "next/navigation";
import { fieldErrors } from "@/components/forms/Field";
import { getSessionUser } from "@/lib/auth/session";
import { parseApplicationForm, slugify } from "@/lib/organizations/application";
import { MAX_PHOTOS } from "@/lib/organizations/media";
import { getMyOrganization } from "@/lib/organizations/queries";
import { chosenFiles, uploadImages } from "@/lib/storage/images";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export type ApplicationState =
  | { status: "idle" }
  | { status: "error"; message: string; fieldErrors?: Record<string, string> };

/** Demande d'inscription d'une association (étape 1 du parcours). Suite : /bienvenue/association. */
export async function submitApplication(_prev: ApplicationState, form: FormData): Promise<ApplicationState> {
  const user = await getSessionUser();
  if (!user) return { status: "error", message: "Connectez-vous pour envoyer une demande." };
  if (await getMyOrganization(user.id)) redirect("/bienvenue/association");

  const parsed = parseApplicationForm(form);
  if (!parsed.success) return { status: "error", message: "Certains champs sont à corriger.", fieldErrors: fieldErrors(parsed.error.issues) };
  const d = parsed.data;

  // Logo et photos d'abord : en cas d'erreur, rien n'est créé et la personne peut réessayer.
  const [logo] = chosenFiles(form, "logo");
  const photos = chosenFiles(form, "photos").slice(0, MAX_PHOTOS);
  const uploads = await uploadImages([...(logo ? [logo] : []), ...photos], `organizations/demandes/${user.id}`);
  if (!uploads.ok) return { status: "error", message: uploads.message };
  const urls = [...uploads.urls];
  const logoUrl = logo ? urls.shift()! : null;

  const db = createSupabaseAdminClient();
  const { data: orgId, error } = await db.rpc("submit_organization_application", {
    p_user: user.id,
    p_name: d.name,
    p_slug: slugify(d.name),
    p_description: d.description,
    p_website: d.website ?? "",
    p_siren: d.siren,
    p_rna: d.rna,
    p_contact_email: d.contactEmail,
    p_claims_tax_receipts: d.claimsTaxReceipts,
    p_category_ids: d.categoryIds,
    p_primary_category_id: d.primaryCategoryId,
  });
  if (error || typeof orgId !== "string") {
    console.error("[inscription ONG]", error?.code, error?.message);
    return { status: "error", message: "La demande n’a pas pu être enregistrée. Réessayez dans un instant." };
  }
  const coords = await geocodeAddress({ line1: d.addressLine1, postalCode: d.postalCode, city: d.city });
  const { error: extraError } = await db.from("organizations").update({
    address_line1: d.addressLine1, postal_code: d.postalCode, city: d.city,
    ...(coords ?? {}),
    logo_url: logoUrl, video_url: d.videoUrl, photo_urls: urls,
  }).eq("id", orgId);
  // La demande est bien enregistrée : un complément manquant se corrige ensuite dans la fiche.
  if (extraError) console.error("[inscription ONG] compléments non enregistrés :", extraError.code, extraError.message);
  redirect("/bienvenue/association");
}
