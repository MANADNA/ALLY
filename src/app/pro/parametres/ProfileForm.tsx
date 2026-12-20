"use client";
import { useActionState } from "react";
import { Field, FormMessage, inputClass } from "@/components/forms/Field";
import { Button } from "@/components/ui/Button";
import { updateProfile, type SettingsState } from "./actions";

export function ProfileForm({ defaults }: { defaults: { publicName: string; legalName: string; siret: string } }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(updateProfile, { status: "idle" });
  const f = state.status === "error" ? state.fields ?? {} : {};
  return (
    <form action={action} className="flex flex-col gap-4">
      <FormMessage state={state} />
      <Field label="Nom affiché aux clients" name="publicName" error={f.publicName} hint="Votre nom d’artiste ou d’enseigne.">
        <input id="publicName" name="publicName" required defaultValue={defaults.publicName} className={inputClass} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Raison sociale (facultatif)" name="legalName" error={f.legalName}>
          <input id="legalName" name="legalName" defaultValue={defaults.legalName} className={inputClass} />
        </Field>
        <Field label="SIRET (facultatif)" name="siret" error={f.siret}>
          <input id="siret" name="siret" inputMode="numeric" defaultValue={defaults.siret} className={inputClass} />
        </Field>
      </div>
      <div><Button type="submit" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer"}</Button></div>
    </form>
  );
}
