"use client";
import { useActionState, useMemo, useState } from "react";
import { Field, FormMessage, inputClass } from "@/components/forms/Field";
import { SplitSummary } from "@/components/payment/SplitSummary";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { OrgOption } from "@/lib/encashments/queries";
import { parseEurosToCents, parsePercentToBps } from "@/lib/money/parse";
import { computeSplit } from "@/lib/split";
import { createEncashment, type FormState } from "../actions";

function safe<T>(fn: () => T): T | null {
  try { return fn(); } catch { return null; }
}

export function EncashmentForm({ organizations, proKind, defaults }: {
  organizations: OrgOption[];
  proKind: "artist" | "merchant";
  defaults: { organizationId: string; ngoShare: string; contribution: string; cause: string };
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(createEncashment, { status: "idle" });
  const [kind, setKind] = useState<"product" | "free_amount">(proKind === "merchant" ? "free_amount" : "product");
  const [price, setPrice] = useState(kind === "free_amount" ? "" : "");
  const [share, setShare] = useState(defaults.ngoShare);
  const [contribution, setContribution] = useState(defaults.contribution);
  const [orgId, setOrgId] = useState(defaults.organizationId || organizations[0]?.id || "");
  const f = state.status === "error" ? state.fields ?? {} : {};

  // Aperçu : pour un montant libre, on simule une vente de 40 €.
  const preview = useMemo(() => {
    const priceCents = kind === "product" ? safe(() => parseEurosToCents(price)) : 4000;
    const bps = safe(() => parsePercentToBps(share || "0"));
    const contrib = safe(() => parseEurosToCents(contribution || "0"));
    if (!priceCents || bps === null || contrib === null) return null;
    return safe(() => computeSplit({ professionalType: proKind, priceCents, ngoShareBps: bps, professionalContributionCents: contrib }));
  }, [kind, price, share, contribution, proKind]);
  const orgName = organizations.find((o) => o.id === orgId)?.name;

  if (organizations.length === 0) {
    return <p className="rounded-xl bg-warning-50 p-4 text-warning-700">Aucune association vérifiée n’est encore disponible.</p>;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <form action={action} className="flex flex-col gap-5">
        <FormMessage state={state} />
        <input type="hidden" name="kind" value={kind} />
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-surface p-1.5">
          {([["product", "Œuvre / produit (prix fixe)"], ["free_amount", "Montant libre (en magasin)"]] as const).map(([v, label]) => (
            <button key={v} type="button" onClick={() => setKind(v)}
              className={`rounded-xl px-3 py-2 text-sm font-semibold ${kind === v ? "bg-white text-brand-700 shadow-sm" : "text-ink-500"}`}>
              {label}
            </button>
          ))}
        </div>
        <Field label={kind === "product" ? "Nom de l’œuvre ou du produit" : "Nom de la prestation"} name="title" error={f.title}>
          <input id="title" name="title" required placeholder={kind === "product" ? "Horizon Bleu" : "Coupe et brushing"} className={inputClass} />
        </Field>
        {kind === "product" && (
          <Field label="Prix" name="price" error={f.price} hint="En euros, par exemple 1 000 ou 40,50.">
            <input id="price" name="price" inputMode="decimal" required value={price} onChange={(e) => setPrice(e.target.value)} className={inputClass} />
          </Field>
        )}
        {kind === "free_amount" && (
          <p className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-700">
            Vous saisirez le montant au moment de la vente ; le client scanne le QR code et paie.
          </p>
        )}
        <Field label="Association soutenue" name="organizationId" error={f.organizationId}>
          <select id="organizationId" name="organizationId" value={orgId} onChange={(e) => setOrgId(e.target.value)} className={inputClass}>
            {organizations.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Part reversée à l’association (%)" name="ngoShare" error={f.ngoShareBps} hint="Sur le prix de vente, de 0 à 100 %.">
            <input id="ngoShare" name="ngoShare" inputMode="decimal" value={share} onChange={(e) => setShare(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Contribution fixe en plus (facultatif)" name="contribution" error={f.contributionCents} hint="Prise sur votre part, en euros par vente.">
            <input id="contribution" name="contribution" inputMode="decimal" value={contribution} onChange={(e) => setContribution(e.target.value)} className={inputClass} />
          </Field>
        </div>
        <Field label="Cause (affichée au client)" name="cause" error={f.cause}>
          <input id="cause" name="cause" defaultValue={defaults.cause} placeholder="Protection des océans" className={inputClass} />
        </Field>
        <details className="rounded-xl border border-brand-100 p-4">
          <summary className="cursor-pointer text-sm font-semibold">Plus d’options</summary>
          <div className="mt-4 flex flex-col gap-4">
            <Field label="Description" name="description"><textarea id="description" name="description" rows={3} className={inputClass} /></Field>
            <Field label="Message au client (le pourquoi)" name="message"><textarea id="message" name="message" rows={2} className={inputClass} /></Field>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="allowCustomerChoice" defaultChecked className="accent-brand-600" />
              Laisser le client choisir parmi des associations suggérées
            </label>
            <fieldset className="flex flex-col gap-1.5">
              <legend className="text-sm font-semibold">Associations suggérées (5 au maximum)</legend>
              <div className="grid max-h-48 gap-1.5 overflow-y-auto sm:grid-cols-2">
                {organizations.filter((o) => o.id !== orgId).map((o) => (
                  <label key={o.id} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="suggestedOrganizationIds" value={o.id} className="accent-brand-600" />{o.name}
                  </label>
                ))}
              </div>
              {f.suggestedOrganizationIds && <p className="text-xs text-danger-700">{f.suggestedOrganizationIds}</p>}
            </fieldset>
          </div>
        </details>
        <Button type="submit" disabled={pending} className="self-start">{pending ? "Création…" : "Créer le lien"}</Button>
      </form>
      <Card className="h-fit lg:sticky lg:top-6">
        <p className="mb-3 text-sm font-bold">Aperçu de la répartition{kind === "free_amount" && " (exemple : vente de 40 €)"}</p>
        {preview ? <SplitSummary split={preview} organizationName={orgName} showSellerNet /> :
          <p className="text-sm text-ink-500">Indiquez un prix et un pourcentage valides pour voir la répartition.</p>}
      </Card>
    </div>
  );
}
