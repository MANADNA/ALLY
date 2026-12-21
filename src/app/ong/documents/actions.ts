"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { writeAudit } from "@/lib/audit";
import { fieldErrors } from "@/components/forms/Field";
import { requireOrganizationMember } from "@/lib/organizations/membership";
import { chosenFiles } from "@/lib/storage/images";
import { getTaxReceiptSettings, uploadTaxDocument } from "@/lib/tax-receipts/queries";
import { mandateSchema } from "@/lib/tax-receipts/rules";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export type MandateState =
  | { status: "idle" }
  | { status: "done"; message: string }
  | { status: "error"; message: string; fieldErrors?: Record<string, string> };

const addressSchema = z.object({
  addressLine1: z.string().trim().min(3, "Indiquez l’adresse du siège.").max(200),
  postalCode: z.string().trim().regex(/^\d{5}$/, "Code postal à 5 chiffres."),
  city: z.string().trim().min(1, "Indiquez la ville.").max(100),
});

const str = (form: FormData, k: string) => String(form.get(k) ?? "");

/**
 * L'association active les reçus fiscaux : elle déclare être habilitée et mandate la plateforme
 * pour les émettre en son nom. L'équipe vérifie ensuite (document justificatif) avant le premier reçu.
 */
export async function requestTaxReceipts(_prev: MandateState, form: FormData): Promise<MandateState> {
  const { user, org } = await requireOrganizationMember();
  if (!org) return { status: "error", message: "Aucune association n’est rattachée à votre compte." };
  const before = await getTaxReceiptSettings(org.id);
  if (!before) return { status: "error", message: "Cette fonction n’est pas encore ouverte. Réessayez un peu plus tard." };

  const parsed = mandateSchema.safeParse({
    declare: str(form, "declare"), orgKind: str(form, "orgKind"), orgKindDetail: str(form, "orgKindDetail"),
    object: str(form, "object"), signatoryName: str(form, "signatoryName"), signatoryTitle: str(form, "signatoryTitle"),
  });
  const needsAddress = !before.address_line1 || !before.postal_code || !before.city;
  const address = needsAddress
    ? addressSchema.safeParse({ addressLine1: str(form, "addressLine1"), postalCode: str(form, "postalCode"), city: str(form, "city") })
    : null;
  if (!parsed.success || (address && !address.success)) {
    return { status: "error", message: "Vérifiez les champs signalés.", fieldErrors: {
      ...(parsed.success ? {} : fieldErrors(parsed.error.issues)),
      ...(address && !address.success ? fieldErrors(address.error.issues) : {}),
    } };
  }

  let documentPath = before.tax_receipt_document_path;
  const [doc] = chosenFiles(form, "document");
  if (doc) {
    const up = await uploadTaxDocument(doc, org.id);
    if (!up.ok) return { status: "error", message: up.message, fieldErrors: { document: up.message } };
    documentPath = up.path;
  }

  const d = parsed.data;
  const after = {
    tax_receipt_mandate_at: new Date().toISOString(),
    tax_receipt_mandate_by: user.id,
    tax_receipt_org_kind: d.orgKind,
    tax_receipt_org_kind_detail: d.orgKindDetail || null,
    tax_receipt_object: d.object,
    tax_receipt_signatory_name: d.signatoryName,
    tax_receipt_signatory_title: d.signatoryTitle,
    tax_receipt_document_path: documentPath,
    ...(address?.success ? { address_line1: address.data.addressLine1, postal_code: address.data.postalCode, city: address.data.city } : {}),
  };
  const { error } = await createSupabaseAdminClient().from("organizations")
    .update({ ...after, updated_at: new Date().toISOString() }).eq("id", org.id);
  if (error) return { status: "error", message: `Enregistrement impossible (${error.code}).` };
  await writeAudit({ actorId: user.id, action: "organization.tax_receipts_requested", entityType: "organization", entityId: org.id,
    before: { tax_receipt_mandate_at: before.tax_receipt_mandate_at, tax_receipt_status: before.tax_receipt_status }, after });
  revalidatePath("/ong/documents");
  return {
    status: "done",
    message: before.tax_receipt_status === "eligible"
      ? "C’est enregistré : les reçus fiscaux sont actifs."
      : "Merci ! L’équipe vérifie votre habilitation, puis les reçus partiront automatiquement.",
  };
}

/** L'association retire son mandat : plus aucun reçu n'est émis en son nom (les reçus déjà émis restent valables). */
export async function stopTaxReceipts(): Promise<void> {
  const { user, org } = await requireOrganizationMember();
  if (!org) return;
  const before = await getTaxReceiptSettings(org.id);
  if (!before?.tax_receipt_mandate_at) return;
  const { error } = await createSupabaseAdminClient().from("organizations")
    .update({ tax_receipt_mandate_at: null, updated_at: new Date().toISOString() }).eq("id", org.id);
  if (error) throw new Error(`Arrêt impossible (${error.code}).`);
  await writeAudit({ actorId: user.id, action: "organization.tax_receipts_stopped", entityType: "organization", entityId: org.id,
    before: { tax_receipt_mandate_at: before.tax_receipt_mandate_at }, after: { tax_receipt_mandate_at: null } });
  revalidatePath("/ong/documents");
}
