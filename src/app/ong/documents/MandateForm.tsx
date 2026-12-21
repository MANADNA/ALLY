"use client";
import { useActionState, useState } from "react";
import { Field, FormMessage, inputClass } from "@/components/forms/Field";
import { Button } from "@/components/ui/Button";
import { APP_NAME } from "@/config/app";
import { KIND_NEEDS_DETAIL, ORG_KINDS, ORG_KIND_KEYS, type OrgKind } from "@/lib/tax-receipts/rules";
import { requestTaxReceipts, type MandateState } from "./actions";

const idle: MandateState = { status: "idle" };

/** Activation des reçus fiscaux : une case à cocher et quatre réponses courtes. */
export function MandateForm({ initial, needsAddress, hasDocument }: {
  initial: { orgKind: string; orgKindDetail: string; object: string; signatoryName: string; signatoryTitle: string };
  needsAddress: boolean;
  hasDocument: boolean;
}) {
  const [state, action, pending] = useActionState(requestTaxReceipts, idle);
  const [kind, setKind] = useState<string>(initial.orgKind || "interet_general");
  const err = state.status === "error" ? state.fieldErrors ?? {} : {};
  if (state.status === "done") return <FormMessage state={state} />;
  return (
    <form action={action} className="flex flex-col gap-4">
      <FormMessage state={state} />
      <Field label="Qualité de l’association" name="orgKind" error={err.orgKind}>
        <select id="orgKind" name="orgKind" value={kind} onChange={(e) => setKind(e.target.value)} className={inputClass}>
          {ORG_KIND_KEYS.map((k) => <option key={k} value={k}>{ORG_KINDS[k]}</option>)}
        </select>
      </Field>
      {KIND_NEEDS_DETAIL.has(kind as OrgKind) && (
        <Field label={kind === "utilite_publique" ? "Date du décret de reconnaissance" : "Nature de l’organisme"} name="orgKindDetail" error={err.orgKindDetail}>
          <input id="orgKindDetail" name="orgKindDetail" defaultValue={initial.orgKindDetail} className={inputClass} />
        </Field>
      )}
      <Field label="Objet de l’association (une phrase)" name="object" error={err.object} hint="Il figure sur le reçu. Ex. : aide alimentaire aux familles en difficulté.">
        <input id="object" name="object" defaultValue={initial.object} className={inputClass} required maxLength={300} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nom du signataire" name="signatoryName" error={err.signatoryName}>
          <input id="signatoryName" name="signatoryName" defaultValue={initial.signatoryName} className={inputClass} required autoComplete="name" />
        </Field>
        <Field label="Sa fonction" name="signatoryTitle" error={err.signatoryTitle}>
          <input id="signatoryTitle" name="signatoryTitle" defaultValue={initial.signatoryTitle} className={inputClass} required placeholder="Président·e, trésorier·e…" />
        </Field>
      </div>
      {needsAddress && (
        <div className="grid gap-4 sm:grid-cols-[2fr_1fr_1fr]">
          <Field label="Adresse du siège" name="addressLine1" error={err.addressLine1}>
            <input id="addressLine1" name="addressLine1" className={inputClass} required autoComplete="street-address" />
          </Field>
          <Field label="Code postal" name="postalCode" error={err.postalCode}>
            <input id="postalCode" name="postalCode" className={inputClass} required inputMode="numeric" maxLength={5} />
          </Field>
          <Field label="Ville" name="city" error={err.city}>
            <input id="city" name="city" className={inputClass} required />
          </Field>
        </div>
      )}
      <Field label={`Justificatif ${hasDocument ? "(déjà envoyé, facultatif)" : "(si vous l’avez)"}`} name="document" error={err.document}
        hint="Rescrit fiscal, décret, ou à défaut vos statuts. PDF, JPG ou PNG, 4 Mo maximum. L’équipe peut vous le demander.">
        <input id="document" name="document" type="file" accept="application/pdf,image/jpeg,image/png" className="text-sm" />
      </Field>
      <label className="flex items-start gap-3 rounded-xl bg-brand-50 p-4 text-sm text-ink-700">
        <input type="checkbox" name="declare" className="mt-1 h-4 w-4 shrink-0" required />
        <span>
          Je certifie que l’association est <b>habilitée à délivrer des reçus fiscaux</b> (organisme d’intérêt général, article 200 du code général
          des impôts) et je <b>mandate {APP_NAME}</b> pour émettre en son nom les reçus des dons libres des clients. L’association reste responsable
          de ces reçus et de sa déclaration annuelle.
        </span>
      </label>
      {err.declare && <p className="text-xs font-medium text-danger-700">{err.declare}</p>}
      <Button type="submit" disabled={pending} className="self-start">{pending ? "Envoi…" : "Activer les reçus fiscaux"}</Button>
    </form>
  );
}
