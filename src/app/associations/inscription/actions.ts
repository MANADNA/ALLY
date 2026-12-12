"use server";
import { getSessionUser } from "@/lib/auth/session";
import { parseApplicationForm, slugify } from "@/lib/organizations/application";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export type ApplicationState =
  | { status: "idle" }
  | { status: "error"; message: string; fieldErrors?: Record<string, string> }
  | { status: "sent"; name: string };

export async function submitApplication(_prev: ApplicationState, form: FormData): Promise<ApplicationState> {
  const user = await getSessionUser();
  if (!user) return { status: "error", message: "Connectez-vous pour envoyer une demande." };

  const parsed = parseApplicationForm(form);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fieldErrors[key] ??= issue.message;
    }
    return { status: "error", message: "Certains champs sont à corriger.", fieldErrors };
  }
  const d = parsed.data;
  const { error } = await createSupabaseAdminClient().rpc("submit_organization_application", {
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
  if (error) {
    console.error("[inscription ONG]", error.code, error.message);
    return { status: "error", message: "La demande n’a pas pu être enregistrée. Réessayez dans un instant." };
  }
  return { status: "sent", name: d.name };
}
