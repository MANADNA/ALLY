"use server";
import { refresh } from "next/cache";
import { requireRole } from "@/lib/auth/session";
import { inviteValidatedOrganization, type InviteResult } from "@/lib/email/invitations";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { REVIEW_ACTIONS, transition, TransitionError, type OrganizationStatus, type ReviewAction } from "@/lib/organizations/status";

export type ReviewState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "done"; message: string; invite?: InviteResult };

const TAX_STATUSES = ["eligible", "not_eligible", "unknown"] as const;

export async function reviewOrganization(_prev: ReviewState, form: FormData): Promise<ReviewState> {
  const admin = await requireRole("admin"); // revérifié à chaque action, côté serveur
  const orgId = String(form.get("orgId") ?? "");
  const action = String(form.get("action") ?? "") as ReviewAction;
  const currentStatus = String(form.get("currentStatus") ?? "") as OrganizationStatus;
  const note = String(form.get("note") ?? "").trim().slice(0, 2000);
  const taxRaw = String(form.get("taxStatus") ?? "");
  const taxStatus = (TAX_STATUSES as readonly string[]).includes(taxRaw) ? (taxRaw as (typeof TAX_STATUSES)[number]) : null;
  const taxProof = String(form.get("taxProof") ?? "").trim().slice(0, 300);

  if (!REVIEW_ACTIONS.includes(action)) return { status: "error", message: "Action inconnue." };
  let result;
  try {
    result = transition(currentStatus, action);
  } catch (e) {
    if (e instanceof TransitionError) return { status: "error", message: e.message };
    throw e;
  }
  if (result.requiresNote && !note) {
    return { status: "error", message: "Ajoutez une note : elle explique la décision à l’association." };
  }
  if (taxStatus === "eligible" && !taxProof) {
    return { status: "error", message: "Indiquez la référence du justificatif pour marquer l’ONG « habilitée »." };
  }

  const { error } = await createSupabaseAdminClient().rpc("review_organization", {
    p_org: orgId,
    p_actor: admin.id,
    p_action: action,
    p_next: result.next,
    p_note: note,
    p_tax_status: taxStatus,
    p_tax_proof: taxProof || null,
  });
  if (error) {
    console.error("[validation ONG]", error.code, error.message);
    return { status: "error", message: `Décision refusée par la base : ${error.message}` };
  }
  refresh();
  if (action === "validate") {
    // Invitation à activer les dons : un e-mail, un seul bouton.
    const invite = await inviteValidatedOrganization(orgId).catch((e) => {
      console.error("[invitation]", e instanceof Error ? e.message : e);
      return { status: "none" } as const;
    });
    const message = invite.status === "sent"
      ? `Association validée. E-mail d’invitation envoyé à ${invite.email}.`
      : "Association validée.";
    return { status: "done", message, invite };
  }
  return { status: "done", message: "Décision enregistrée et tracée dans le journal d’audit." };
}

export type TaxReviewState = { status: "idle" } | { status: "error"; message: string } | { status: "done"; message: string };

/** Décision de l'équipe sur la demande de reçus fiscaux d'une association (tracée). */
export async function reviewTaxReceipts(_prev: TaxReviewState, form: FormData): Promise<TaxReviewState> {
  const admin = await requireRole("admin");
  const orgId = String(form.get("orgId") ?? "");
  const approve = form.get("decision") === "approve";
  const proof = String(form.get("proof") ?? "").trim().slice(0, 300);
  const note = String(form.get("note") ?? "").trim().slice(0, 2000);
  if (approve && !proof) return { status: "error", message: "Indiquez le justificatif vérifié (document envoyé ou référence du rescrit)." };
  if (!approve && !note) return { status: "error", message: "Ajoutez une note : elle explique le refus à l’association." };
  const { error } = await createSupabaseAdminClient().rpc("review_tax_receipts", {
    p_org: orgId, p_actor: admin.id, p_approve: approve, p_proof: proof, p_note: note,
  });
  if (error) {
    console.error("[reçus fiscaux] validation :", error.code, error.message);
    return { status: "error", message: `Décision refusée par la base : ${error.message}` };
  }
  refresh();
  return { status: "done", message: approve ? "Reçus fiscaux activés pour cette association." : "Refus enregistré." };
}
