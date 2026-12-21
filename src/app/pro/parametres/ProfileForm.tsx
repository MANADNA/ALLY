"use client";
import { useActionState } from "react";
import { Field, FormMessage, inputClass } from "@/components/forms/Field";
import { Button } from "@/components/ui/Button";
import { SHOW_HOME_MAP } from "@/config/accueil-sections";
import { updateProfile, type SettingsState } from "./actions";

export function ProfileForm({ defaults }: { defaults: { publicName: string; legalName: string; siret: string; shopAddressLine1: string; shopPostalCode: string; shopCity: string } }) {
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
      {SHOW_HOME_MAP && <fieldset className="flex flex-col gap-3 rounded-2xl bg-surface p-4">
        <legend className="px-1 text-sm font-semibold">Apparaître sur la carte (facultatif)</legend>
        <p className="text-sm text-ink-500">
          Indiquez l’adresse de votre boutique ou de votre atelier : elle sera affichée sur la carte publique des partenaires.
          Laissez vide pour ne pas apparaître.
        </p>
        <Field label="Adresse" name="shopAddressLine1" error={f.shopAddressLine1}>
          <input id="shopAddressLine1" name="shopAddressLine1" defaultValue={defaults.shopAddressLine1} autoComplete="street-address" className={inputClass} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
          <Field label="Code postal" name="shopPostalCode" error={f.shopPostalCode}>
            <input id="shopPostalCode" name="shopPostalCode" defaultValue={defaults.shopPostalCode} autoComplete="postal-code" inputMode="numeric" className={inputClass} />
          </Field>
          <Field label="Ville" name="shopCity" error={f.shopCity}>
            <input id="shopCity" name="shopCity" defaultValue={defaults.shopCity} autoComplete="address-level2" className={inputClass} />
          </Field>
        </div>
      </fieldset>}
      <div><Button type="submit" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer"}</Button></div>
    </form>
  );
}
