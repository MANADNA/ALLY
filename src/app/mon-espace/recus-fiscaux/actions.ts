"use server";
import { redirect } from "next/navigation";
import { fieldErrors } from "@/components/forms/Field";
import { getIssuingStates, issueTaxReceipt } from "@/lib/tax-receipts/queries";
import { donorSchema, receiptAvailability } from "@/lib/tax-receipts/rules";
import { loadMySpace } from "../_components/data";

export type DonorState =
  | { status: "idle" }
  | { status: "error"; message: string; fieldErrors?: Record<string, string> };

/** Le donateur demande son reçu : vérifie que le paiement est le sien et qu'il y a droit, puis l'émet. */
export async function requestReceipt(_prev: DonorState, form: FormData): Promise<DonorState> {
  const transactionId = String(form.get("transactionId") ?? "");
  const { user, contributions } = await loadMySpace();
  const c = contributions.find((x) => x.source === "transaction" && x.id === transactionId);
  if (!c) return { status: "error", message: "Paiement introuvable dans votre espace." };
  const orgs = await getIssuingStates([c.organizationId]);
  if (receiptAvailability(c, orgs.get(c.organizationId) ?? null) !== "available") {
    return { status: "error", message: "Ce paiement n’ouvre pas droit à un reçu fiscal émis ici." };
  }
  if (form.get("consent") !== "on") {
    return { status: "error", message: "Cochez la case pour accepter la transmission de vos coordonnées à l’association.", fieldErrors: { consent: "Obligatoire pour émettre le reçu." } };
  }
  const parsed = donorSchema.safeParse({
    donorName: form.get("donorName") ?? "", addressLine1: form.get("addressLine1") ?? "", postalCode: form.get("postalCode") ?? "",
    city: form.get("city") ?? "", country: form.get("country") ?? "",
  });
  if (!parsed.success) return { status: "error", message: "Vérifiez les champs signalés.", fieldErrors: fieldErrors(parsed.error.issues) };
  const r = await issueTaxReceipt({ transactionId, userId: user.id, email: user.email, ...parsed.data });
  if (!r.ok) return { status: "error", message: r.message };
  redirect(`/mon-espace/recus-fiscaux/${transactionId}`);
}
