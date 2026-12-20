"use client";
import { useActionState, useState } from "react";
import { Field, FormMessage, inputClass } from "@/components/forms/Field";
import { Button } from "@/components/ui/Button";
import { POST_KIND_LABELS, type PostKind } from "@/lib/organizations/content";
import { createPost, createProject, updateProfile, type FormState } from "../actions";

const idle: FormState = { status: "idle" };
const errorsOf = (s: FormState) => (s.status === "error" ? s.fieldErrors ?? {} : {});

export function ProfileForm({ initial }: {
  initial: { description: string; website: string; logoUrl: string; coverImageUrl: string; contactEmail: string };
}) {
  const [state, action, pending] = useActionState(updateProfile, idle);
  const err = errorsOf(state);
  return (
    <form action={action} className="flex flex-col gap-4">
      <FormMessage state={state} />
      <Field label="Présentation" name="description" error={err.description} hint="Mission, actions, territoire. Affichée sur votre fiche publique.">
        <textarea id="description" name="description" rows={6} defaultValue={initial.description} className={inputClass} required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Site internet" name="website" error={err.website}>
          <input id="website" name="website" defaultValue={initial.website} className={inputClass} placeholder="https://…" />
        </Field>
        <Field label="Email de contact public" name="contactEmail" error={err.contactEmail}>
          <input id="contactEmail" name="contactEmail" type="email" defaultValue={initial.contactEmail} className={inputClass} />
        </Field>
        <Field label="Logo (adresse de l’image)" name="logoUrl" error={err.logoUrl} hint="Image carrée, adresse https://">
          <input id="logoUrl" name="logoUrl" defaultValue={initial.logoUrl} className={inputClass} placeholder="https://…/logo.png" />
        </Field>
        <Field label="Photo de couverture" name="coverImageUrl" error={err.coverImageUrl} hint="Photo de vos actions, format paysage.">
          <input id="coverImageUrl" name="coverImageUrl" defaultValue={initial.coverImageUrl} className={inputClass} placeholder="https://…/photo.jpg" />
        </Field>
      </div>
      <div><Button type="submit" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer la fiche"}</Button></div>
    </form>
  );
}

export function ProjectForm() {
  const [state, action, pending] = useActionState(createProject, idle);
  const err = errorsOf(state);
  return (
    <form action={action} className="flex flex-col gap-4">
      <FormMessage state={state} />
      <Field label="Nom du projet" name="title" error={err.title}>
        <input id="title" name="title" required className={inputClass} placeholder="Ex. Cantine solidaire de Pointe-à-Pitre" />
      </Field>
      <Field label="Description" name="summary" error={err.summary} hint="À quoi servent les dons, pour qui, quand.">
        <textarea id="summary" name="summary" rows={4} className={inputClass} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Objectif en euros (facultatif)" name="goalCents" error={err.goalCents}>
          <input id="goalCents" name="goalCents" inputMode="decimal" className={inputClass} placeholder="5 000" />
        </Field>
        <Field label="Photo (facultatif)" name="imageUrl" error={err.imageUrl}>
          <input id="imageUrl" name="imageUrl" className={inputClass} placeholder="https://…" />
        </Field>
      </div>
      <div><Button type="submit" disabled={pending}>{pending ? "Publication…" : "Publier le projet"}</Button></div>
    </form>
  );
}

/** Publication. `kinds` limite les types proposés (ex. résultats seulement sur la page Impact). */
export function PostForm({ kinds, projects }: { kinds: PostKind[]; projects: { id: string; title: string }[] }) {
  const [state, action, pending] = useActionState(createPost, idle);
  const [kind, setKind] = useState<PostKind>(kinds[0]);
  const err = errorsOf(state);
  return (
    <form action={action} className="flex flex-col gap-4">
      <FormMessage state={state} />
      {kinds.length > 1 ? (
        <fieldset className="flex flex-wrap gap-2">
          <legend className="mb-1.5 text-sm font-semibold text-ink-900">Type</legend>
          {kinds.map((k) => (
            <label key={k} className={`cursor-pointer rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ${
              kind === k ? "bg-brand-600 text-white ring-brand-600" : "bg-white text-ink-700 ring-brand-100 hover:bg-brand-50"}`}>
              <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="sr-only" />
              {POST_KIND_LABELS[k]}
            </label>
          ))}
        </fieldset>
      ) : <input type="hidden" name="kind" value={kinds[0]} />}
      <Field label="Titre" name="title" error={err.title}>
        <input id="title" name="title" required className={inputClass} />
      </Field>
      <Field label="Texte" name="body" error={err.body}>
        <textarea id="body" name="body" rows={4} className={inputClass} />
      </Field>
      {kind === "result" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Chiffre d’impact" name="impactValue" error={err.impactValue} hint="Nombre entier, ex. 1200">
            <input id="impactValue" name="impactValue" inputMode="numeric" className={inputClass} />
          </Field>
          <Field label="Ce qu’il mesure" name="impactUnit" error={err.impactUnit} hint="Ex. repas servis, arbres plantés">
            <input id="impactUnit" name="impactUnit" className={inputClass} />
          </Field>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {projects.length > 0 && (
          <Field label="Projet lié (facultatif)" name="projectId" error={err.projectId}>
            <select id="projectId" name="projectId" className={inputClass} defaultValue="">
              <option value="">Aucun</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
          </Field>
        )}
        <Field label="Photo (facultatif)" name="imageUrl" error={err.imageUrl}>
          <input id="imageUrl" name="imageUrl" className={inputClass} placeholder="https://…" />
        </Field>
      </div>
      <div><Button type="submit" disabled={pending}>{pending ? "Publication…" : "Publier"}</Button></div>
    </form>
  );
}
