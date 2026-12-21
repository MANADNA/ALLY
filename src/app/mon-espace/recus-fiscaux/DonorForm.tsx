"use client";
import { useActionState } from "react";
import { Field, FormMessage, inputClass } from "@/components/forms/Field";
import { Button } from "@/components/ui/Button";
import { requestReceipt, type DonorState } from "./actions";

const idle: DonorState = { status: "idle" };

/** Nom et adresse du donateur : demandés seulement quand il veut un reçu. */
export function DonorForm({ transactionId, organizationName, initial }: {
  transactionId: string; organizationName: string;
  initial: { donorName: string; addressLine1: string; postalCode: string; city: string; country: string };
}) {
  const [state, action, pending] = useActionState(requestReceipt, idle);
  const err = state.status === "error" ? state.fieldErrors ?? {} : {};
  return (
    <form action={action} className="flex flex-col gap-4">
      <FormMessage state={state} />
      <input type="hidden" name="transactionId" value={transactionId} />
      <Field label="Nom et prénom" name="donorName" error={err.donorName}>
        <input id="donorName" name="donorName" defaultValue={initial.donorName} className={inputClass} required autoComplete="name" />
      </Field>
      <Field label="Adresse" name="addressLine1" error={err.addressLine1}>
        <input id="addressLine1" name="addressLine1" defaultValue={initial.addressLine1} className={inputClass} required autoComplete="street-address" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Code postal" name="postalCode" error={err.postalCode}>
          <input id="postalCode" name="postalCode" defaultValue={initial.postalCode} className={inputClass} required autoComplete="postal-code" />
        </Field>
        <Field label="Ville" name="city" error={err.city}>
          <input id="city" name="city" defaultValue={initial.city} className={inputClass} required autoComplete="address-level2" />
        </Field>
        <Field label="Pays" name="country" error={err.country}>
          <input id="country" name="country" defaultValue={initial.country || "France"} className={inputClass} autoComplete="country-name" />
        </Field>
      </div>
      <label className="flex items-start gap-3 text-sm text-ink-700">
        <input type="checkbox" name="consent" className="mt-1 h-4 w-4 shrink-0" required />
        <span>J’accepte que mes nom et adresse figurent sur le reçu et soient transmis à {organizationName}, qui l’émet et doit le conserver.</span>
      </label>
      {err.consent && <p className="text-xs font-medium text-danger-700">{err.consent}</p>}
      <Button type="submit" disabled={pending} className="self-start">{pending ? "Création…" : "Obtenir mon reçu fiscal"}</Button>
    </form>
  );
}
