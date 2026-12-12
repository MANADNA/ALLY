"use client";
import { useActionState } from "react";
import { FormMessage } from "@/components/forms/Field";
import { Button } from "@/components/ui/Button";
import { createPaymentRequest, type FormState } from "../actions";

/** Écran « terminal de caisse » : le professionnel saisit le montant de la vente. */
export function AmountForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createPaymentRequest, { status: "idle" });
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="id" value={id} />
      <FormMessage state={state} />
      <label htmlFor="amount" className="text-sm font-semibold">Montant de la vente</label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input id="amount" name="amount" inputMode="decimal" required placeholder="40,00" autoComplete="off"
            className="w-full rounded-xl border border-brand-200 px-4 py-3 text-2xl font-bold outline-none focus:border-brand-500" />
          <span className="absolute top-1/2 right-4 -translate-y-1/2 text-xl font-bold text-ink-300">€</span>
        </div>
        <Button type="submit" disabled={pending} className="px-6 text-base">{pending ? "…" : "Encaisser"}</Button>
      </div>
    </form>
  );
}
