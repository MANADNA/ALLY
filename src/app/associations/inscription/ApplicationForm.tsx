"use client";
import { causeIcon } from "@/lib/organizations/causes";
import { useActionState } from "react";
import { Field, FormMessage, inputClass } from "@/components/forms/Field";
import { ImageInput } from "@/components/forms/ImageInput";
import { Button } from "@/components/ui/Button";
import { MAX_PHOTOS } from "@/lib/organizations/media";
import type { Category } from "@/lib/organizations/queries";
import { submitApplication, type ApplicationState } from "./actions";

/** Formulaire court : l'essentiel visible, le reste replié et facultatif. */
export function ApplicationForm({ categories, defaultEmail }: { categories: Category[]; defaultEmail: string }) {
  const [state, action, pending] = useActionState<ApplicationState, FormData>(submitApplication, { status: "idle" });
  const err = state.status === "error" ? state.fieldErrors ?? {} : {};

  return (
    <form action={action} className="flex flex-col gap-5">
      <FormMessage state={state} />
      <Field label="Nom de l’association" name="name" error={err.name}>
        <input id="name" name="name" required className={inputClass} />
      </Field>
      <Field label="SIREN ou numéro RNA" name="officialNumber" error={err.officialNumber} hint="9 chiffres, ou W suivi de 9 chiffres.">
        <input id="officialNumber" name="officialNumber" required className={inputClass} placeholder="123 456 789 ou W971234567" />
      </Field>
      <Field label="Adresse du siège" name="addressLine1" error={err.addressLine1}>
        <input id="addressLine1" name="addressLine1" required autoComplete="address-line1" className={inputClass} />
      </Field>
      <div className="grid grid-cols-[8rem_1fr] gap-3">
        <Field label="Code postal" name="postalCode" error={err.postalCode}>
          <input id="postalCode" name="postalCode" required inputMode="numeric" maxLength={5} autoComplete="postal-code" className={inputClass} />
        </Field>
        <Field label="Ville" name="city" error={err.city}>
          <input id="city" name="city" required autoComplete="address-level2" className={inputClass} />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Cause défendue" name="categoryId" error={err.categoryId}>
          <select id="categoryId" name="categoryId" required className={inputClass} defaultValue="">
            <option value="" disabled>Choisir…</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{causeIcon(c.slug)} {c.name}</option>)}
          </select>
        </Field>
        <Field label="Email de contact" name="contactEmail" error={err.contactEmail}>
          <input id="contactEmail" name="contactEmail" type="email" required defaultValue={defaultEmail} className={inputClass} />
        </Field>
      </div>
      <ImageInput name="logo" label="Logo" maxSide={600} hint="Il apparaîtra sur votre fiche et sur les pages de paiement." />
      <Field label="Présentation" name="description" error={err.description} hint="Quelques phrases : votre mission, vos actions, votre territoire.">
        <textarea id="description" name="description" required rows={4} className={inputClass} />
      </Field>

      <details className="rounded-2xl border border-brand-100 p-4 [&_summary]:cursor-pointer">
        <summary className="text-sm font-semibold text-brand-700">Ajouter une vidéo, des photos ou votre site (facultatif)</summary>
        <div className="mt-4 flex flex-col gap-5">
          <Field label="Vidéo de présentation" name="videoUrl" error={err.videoUrl} hint="Collez un lien YouTube ou Vimeo.">
            <input id="videoUrl" name="videoUrl" className={inputClass} placeholder="https://youtu.be/…" />
          </Field>
          <ImageInput name="photos" label="Photos" multiple max={MAX_PHOTOS} hint={`Jusqu’à ${MAX_PHOTOS} photos de vos actions.`} />
          <Field label="Site internet" name="website" error={err.website}>
            <input id="website" name="website" className={inputClass} placeholder="https://…" />
          </Field>
        </div>
      </details>

      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="claimsTaxReceipts" className="mt-0.5 accent-brand-600" />
        <span>Notre association peut délivrer des reçus fiscaux (un justificatif vous sera demandé).</span>
      </label>
      <Button type="submit" disabled={pending} className="w-full sm:w-auto sm:self-start">
        {pending ? "Envoi…" : "Envoyer ma demande"}
      </Button>
    </form>
  );
}
