"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import type { Category } from "@/lib/organizations/queries";
import { submitApplication, type ApplicationState } from "./actions";

const input = "w-full rounded-xl border border-brand-100 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-400";

function Field({ label, name, error, hint, children }: {
  label: string; name: string; error?: string; hint?: string; children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="text-sm font-semibold text-ink-900">{label}</label>
      {children}
      {hint && !error && <p className="text-xs text-ink-500">{hint}</p>}
      {error && <p className="text-xs font-medium text-danger-700">{error}</p>}
    </div>
  );
}

export function ApplicationForm({ categories, defaultEmail }: { categories: Category[]; defaultEmail: string }) {
  const [state, action, pending] = useActionState<ApplicationState, FormData>(submitApplication, { status: "idle" });

  if (state.status === "sent") {
    return (
      <div className="rounded-[var(--radius-card)] bg-success-50 p-6 text-success-600">
        <p className="text-lg font-bold">Demande envoyée pour « {state.name} »</p>
        <p className="mt-1 text-sm">
          Notre équipe va vérifier l’association (existence légale, gouvernance, comptes publics). Vous recevrez une réponse
          par email. Une fois validée, l’association apparaîtra dans la bibliothèque avec son label.
        </p>
      </div>
    );
  }
  const err = state.status === "error" ? state.fieldErrors ?? {} : {};

  return (
    <form action={action} className="flex flex-col gap-5">
      {state.status === "error" && (
        <p role="alert" className="rounded-xl bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700">{state.message}</p>
      )}
      <Field label="Nom de l’association" name="name" error={err.name}>
        <input id="name" name="name" required className={input} />
      </Field>
      <Field label="Présentation" name="description" error={err.description} hint="Mission, actions menées, territoire.">
        <textarea id="description" name="description" required rows={5} className={input} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="SIREN" name="siren" error={err.siren} hint="9 chiffres. Ou le numéro RNA ci-contre.">
          <input id="siren" name="siren" inputMode="numeric" className={input} />
        </Field>
        <Field label="Numéro RNA" name="rna" error={err.rna} hint="W suivi de 9 chiffres.">
          <input id="rna" name="rna" className={input} />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Site internet (facultatif)" name="website" error={err.website}>
          <input id="website" name="website" className={input} />
        </Field>
        <Field label="Email de contact" name="contactEmail" error={err.contactEmail}>
          <input id="contactEmail" name="contactEmail" type="email" required defaultValue={defaultEmail} className={input} />
        </Field>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-semibold">Rubriques (1 à 3)</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {categories.map((c) => (
            <label key={c.id} className="flex items-center gap-2 rounded-xl border border-brand-100 px-3 py-2 text-sm">
              <input type="checkbox" name="categoryIds" value={c.id} className="accent-brand-600" />
              {c.name}
            </label>
          ))}
        </div>
        {err.categoryIds && <p className="text-xs font-medium text-danger-700">{err.categoryIds}</p>}
      </fieldset>
      <Field label="Rubrique principale" name="primaryCategoryId" error={err.primaryCategoryId}>
        <select id="primaryCategoryId" name="primaryCategoryId" required className={input} defaultValue="">
          <option value="" disabled>Choisir…</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="claimsTaxReceipts" className="mt-0.5 accent-brand-600" />
        <span>
          L’association est habilitée à délivrer des reçus fiscaux. Un justificatif vous sera demandé : tant qu’il
          n’est pas vérifié, l’association sera affichée « statut fiscal non vérifié ».
        </span>
      </label>
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Envoi…" : "Envoyer la demande"}
      </Button>
    </form>
  );
}
