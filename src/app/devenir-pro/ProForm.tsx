"use client";
import { useActionState } from "react";
import { Field, FormMessage, inputClass } from "@/components/forms/Field";
import { Button } from "@/components/ui/Button";
import { becomeProfessional, type ProState } from "./actions";

export function ProForm() {
  const [state, action, pending] = useActionState<ProState, FormData>(becomeProfessional, { status: "idle" });
  const f = state.status === "error" ? state.fields ?? {} : {};
  return (
    <form action={action} className="flex flex-col gap-5">
      <FormMessage state={state} />
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold">Vous êtes</legend>
        {[
          { v: "artist", t: "Artiste / créateur", d: "Œuvres, créations, ventes en ligne." },
          { v: "merchant", t: "Commerçant / indépendant", d: "Prestations, boutique, encaissement en magasin." },
        ].map((o) => (
          <label key={o.v} className="flex cursor-pointer gap-3 rounded-2xl border border-brand-100 p-4 has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50">
            <input type="radio" name="kind" value={o.v} required className="mt-1 accent-brand-600" />
            <span><span className="block font-bold">{o.t}</span><span className="text-sm text-ink-500">{o.d}</span></span>
          </label>
        ))}
        {f.kind && <p className="text-xs text-danger-700">{f.kind}</p>}
      </fieldset>
      <Field label="Nom affiché aux clients" name="publicName" error={f.publicName} hint="Votre nom d’artiste ou le nom de votre commerce.">
        <input id="publicName" name="publicName" required className={inputClass} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Raison sociale (facultatif)" name="legalName" error={f.legalName}>
          <input id="legalName" name="legalName" className={inputClass} />
        </Field>
        <Field label="SIRET (facultatif pour l’instant)" name="siret" error={f.siret} hint="Votre identité et votre IBAN seront vérifiés par Stripe à l’étape 4.">
          <input id="siret" name="siret" inputMode="numeric" className={inputClass} />
        </Field>
      </div>
      <Button type="submit" disabled={pending} className="self-start">{pending ? "Création…" : "Créer mon espace professionnel"}</Button>
    </form>
  );
}
