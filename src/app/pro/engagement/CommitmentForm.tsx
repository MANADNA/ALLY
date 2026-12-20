"use client";
import { useActionState } from "react";
import { Field, FormMessage, inputClass } from "@/components/forms/Field";
import { Button } from "@/components/ui/Button";
import type { OrgOption } from "@/lib/encashments/queries";
import { updateCommitment, type SettingsState } from "../parametres/actions";

export function CommitmentForm({ organizations, defaults }: {
  organizations: OrgOption[];
  defaults: { organizationId: string; ngoShare: string; contribution: string; causeMessage: string };
}) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(updateCommitment, { status: "idle" });
  const f = state.status === "error" ? state.fields ?? {} : {};
  return (
    <form action={action} className="flex flex-col gap-4">
      <FormMessage state={state} />
      <Field label="Association soutenue par défaut" name="organizationId" error={f.organizationId}>
        <select id="organizationId" name="organizationId" defaultValue={defaults.organizationId} className={inputClass}>
          <option value="">Choisir à chaque lien</option>
          {organizations.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Part reversée (%)" name="ngoShare" error={f.ngoShareBps} hint="Sur le prix de vente, de 0 à 100 %.">
          <input id="ngoShare" name="ngoShare" inputMode="decimal" defaultValue={defaults.ngoShare} className={inputClass} />
        </Field>
        <Field label="Contribution fixe par vente (€)" name="contribution" error={f.contributionCents} hint="Facultatif, prise sur votre part.">
          <input id="contribution" name="contribution" inputMode="decimal" defaultValue={defaults.contribution} className={inputClass} />
        </Field>
      </div>
      <Field label="Votre cause en une phrase" name="causeMessage" error={f.causeMessage} hint="Affichée sur vos pages de paiement, par exemple « Pour l’éducation des enfants ».">
        <input id="causeMessage" name="causeMessage" defaultValue={defaults.causeMessage} className={inputClass} />
      </Field>
      <div><Button type="submit" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer mon engagement"}</Button></div>
    </form>
  );
}
