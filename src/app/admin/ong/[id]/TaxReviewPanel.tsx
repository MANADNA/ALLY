"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { reviewTaxReceipts, type TaxReviewState } from "./actions";

const input = "w-full rounded-xl border border-brand-100 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-400";

export function TaxReviewPanel({ orgId, defaultProof }: { orgId: string; defaultProof: string }) {
  const [state, action, pending] = useActionState<TaxReviewState, FormData>(reviewTaxReceipts, { status: "idle" });
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="orgId" value={orgId} />
      {state.status !== "idle" && (
        <p role="status" className={`rounded-xl px-4 py-3 text-sm font-medium ${state.status === "error" ? "bg-danger-50 text-danger-700" : "bg-success-50 text-success-600"}`}>
          {state.message}
        </p>
      )}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="proof" className="text-sm font-semibold">Justificatif vérifié</label>
        <input id="proof" name="proof" defaultValue={defaultProof} className={input} placeholder="ex. rescrit fiscal du 12/03/2025" />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="taxNote" className="text-sm font-semibold">Note pour l’association (obligatoire en cas de refus)</label>
        <textarea id="taxNote" name="note" rows={2} className={input} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" name="decision" value="approve" disabled={pending}>Valider les reçus fiscaux</Button>
        <Button type="submit" name="decision" value="refuse" variant="danger" disabled={pending}>Refuser</Button>
      </div>
    </form>
  );
}
