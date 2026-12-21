"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { ACTION_LABELS, type OrganizationStatus, type ReviewAction } from "@/lib/organizations/status";
import { reviewOrganization, type ReviewState } from "./actions";

const input = "w-full rounded-xl border border-brand-100 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-400";

export function ReviewPanel({ orgId, status, actions, taxStatus }: {
  orgId: string; status: OrganizationStatus; actions: ReviewAction[]; taxStatus: string;
}) {
  const [state, formAction, pending] = useActionState<ReviewState, FormData>(reviewOrganization, { status: "idle" });
  if (actions.length === 0) return <p className="text-sm text-ink-500">Aucune action possible : l’ONG est retirée.</p>;

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="orgId" value={orgId} />
      <input type="hidden" name="currentStatus" value={status} />
      {state.status !== "idle" && (
        <p role="status" className={`rounded-xl px-4 py-3 text-sm font-medium ${
          state.status === "error" ? "bg-danger-50 text-danger-700" : "bg-success-50 text-success-600"}`}>
          {state.message}
        </p>
      )}
      {state.status === "done" && state.invite?.status === "manual" && (
        <div className="flex flex-col items-start gap-2 rounded-xl bg-brand-50 px-4 py-3 text-sm">
          <p>L’envoi automatique d’e-mails n’est pas encore configuré. Envoyez l’invitation en un clic depuis votre messagerie :</p>
          <a href={state.invite.mailto} className="rounded-xl bg-brand-600 px-4 py-2 font-semibold text-white hover:bg-brand-700">
            Envoyer l’invitation à {state.invite.email}
          </a>
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="note" className="text-sm font-semibold">Note pour l’association</label>
        <textarea id="note" name="note" rows={3} className={input}
          placeholder="Obligatoire pour refuser, suspendre ou demander des compléments." />
      </div>
      {actions.includes("validate") && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="taxStatus" className="text-sm font-semibold">Statut fiscal vérifié</label>
            <select id="taxStatus" name="taxStatus" defaultValue={taxStatus} className={input}>
              <option value="unknown">Non vérifié</option>
              <option value="eligible">Habilitée aux reçus fiscaux</option>
              <option value="not_eligible">Ne délivre pas de reçu fiscal</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="taxProof" className="text-sm font-semibold">Référence du justificatif</label>
            <input id="taxProof" name="taxProof" className={input} placeholder="ex. rescrit fiscal reçu le 12/12" />
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {actions.map((a) => (
          <Button key={a} type="submit" name="action" value={a} disabled={pending}
            variant={a === "validate" || a === "reinstate" || a === "start_review" ? "primary" : a === "reject" || a === "suspend" ? "danger" : "secondary"}>
            {ACTION_LABELS[a]}
          </Button>
        ))}
      </div>
    </form>
  );
}
