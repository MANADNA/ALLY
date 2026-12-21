"use client";
import { useActionState, useMemo, useState } from "react";
import { startCheckout } from "@/app/payer/actions";
import { Arrow, buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { PublicPayment } from "@/lib/encashments/queries";
import { formatBps, formatCents, parseEurosToCents } from "@/lib/money/parse";
import { computeSplit } from "@/lib/split";
import { SplitSummary } from "./SplitSummary";

const TIP_PRESETS = [0, 100, 200];

/**
 * Page de paiement côté client : choix de l’ONG, don libre, contribution facultative à la plateforme.
 * Ceci est un APERÇU : au paiement (étape 4), le serveur recalculera tout à partir des données en base ;
 * le navigateur ne fixe jamais le prix ni la part de l’ONG.
 */
export function PaymentPreview({ payment, presets, appName, source, publicId }: {
  payment: PublicPayment; presets: number[]; appName: string; source: "lien" | "magasin"; publicId: string;
}) {
  const [state, formAction, pending] = useActionState(startCheckout, null);
  const [email, setEmail] = useState("");
  const e = payment.encashment;
  const priceCents = payment.requestAmountCents ?? e.price_cents ?? 0;
  const [orgId, setOrgId] = useState(payment.defaultOrganization?.id ?? payment.organizations[0]?.id);
  const [donation, setDonation] = useState(0);
  const [custom, setCustom] = useState("");
  const [tip, setTip] = useState(0); // jamais pré-sélectionnée
  const org = payment.organizations.find((o) => o.id === orgId) ?? payment.organizations[0];

  const freeDonationCents = useMemo(() => {
    if (custom) { try { return parseEurosToCents(custom); } catch { return 0; } }
    return donation;
  }, [custom, donation]);

  const split = useMemo(() => {
    try {
      return computeSplit({
        professionalType: payment.professional.kind, priceCents, ngoShareBps: e.ngo_share_bps,
        freeDonationCents, professionalContributionCents: e.contribution_cents, platformTipCents: tip,
      });
    } catch { return null; }
  }, [payment.professional.kind, priceCents, e.ngo_share_bps, e.contribution_cents, freeDonationCents, tip]);

  const chip = (active: boolean) =>
    `min-h-11 rounded-full border-[1.5px] border-ink-900 px-4 py-2 text-sm font-semibold text-ink-900 transition active:scale-[0.97] ${active ? "bg-citron" : "bg-white hover:bg-citron/50"}`;

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-2">
        <p className="label-mono">Vous payez chez</p>
        <p className="-mt-1 text-3xl font-semibold tracking-[-0.04em]">{payment.professional.public_name}</p>
        <h1 className="text-lg font-semibold text-ink-700">{e.title}</h1>
        <p className="num-display text-7xl text-ink-900">{formatCents(priceCents)}</p>
        {e.description && <p className="text-sm text-ink-700">{e.description}</p>}
        <div className="mt-2 rounded-2xl bg-citron px-4 py-3 text-sm text-ink-900">
          ♥ {e.cause ? <>Soutient : <b>{e.cause}</b>. </> : null}
          Le vendeur reverse <b>{formatBps(e.ngo_share_bps)}</b>{e.contribution_cents > 0 && <> + <b>{formatCents(e.contribution_cents)}</b></>} à l’association.
        </div>
        {e.message && <p className="accent-serif text-xl text-ink-700">« {e.message} »</p>}
      </Card>

      {payment.organizations.length > 1 && (
        <Card className="flex flex-col gap-2">
          <p className="font-bold">Choisissez l’association</p>
          {payment.organizations.map((o) => (
            <label key={o.id} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border-[1.5px] border-ink-900/15 px-3 py-2.5 has-[:checked]:border-ink-900 has-[:checked]:bg-citron">
              <input type="radio" name="org" checked={orgId === o.id} onChange={() => setOrgId(o.id)} className="accent-brand-600" />
              <span className="flex-1 text-sm font-semibold">{o.name}</span>
              <a href={`/associations/${o.slug}`} target="_blank" className="text-sm text-brand-600 underline">Fiche</a>
            </label>
          ))}
        </Card>
      )}

      <Card className="flex flex-col gap-3">
        <p className="font-bold">Souhaitez-vous ajouter un don ?</p>
        <p className="-mt-2 text-sm text-ink-700">100 % pour {org?.name ?? "l’association"}.</p>
        <div className="flex flex-wrap gap-2">
          {presets.map((c) => (
            <button key={c} type="button" className={chip(!custom && donation === c)} onClick={() => { setDonation(c); setCustom(""); }}>
              +{formatCents(c).replace(",00", "")}
            </button>
          ))}
          <button type="button" className={chip(!custom && donation === 0)} onClick={() => { setDonation(0); setCustom(""); }}>Non merci</button>
          <input value={custom} onChange={(ev) => setCustom(ev.target.value)} inputMode="decimal" placeholder="Autre montant"
            aria-label="Autre montant de don" className="min-h-11 w-40 rounded-full border-[1.5px] border-ink-900/30 bg-white px-4 py-2 text-sm outline-none focus:border-brand-600" />
        </div>
      </Card>

      <Card className="flex flex-col gap-3">
        <p className="font-bold">Soutenir {appName} (facultatif)</p>
        <p className="-mt-2 text-sm text-ink-700">{appName} ne prend pas de commission : la plateforme vit de ces contributions volontaires.</p>
        <div className="flex flex-wrap gap-2">
          {TIP_PRESETS.map((c) => (
            <button key={c} type="button" className={chip(tip === c)} onClick={() => setTip(c)}>
              {c === 0 ? "Non merci" : `+${formatCents(c).replace(",00", "")}`}
            </button>
          ))}
        </div>
      </Card>

      <Card className="flex flex-col gap-4">
        {split ? <SplitSummary split={split} organizationName={org?.name} /> : <p className="text-sm text-danger-700">Montant invalide.</p>}
        <form action={formAction} className="flex flex-col gap-3">
          <input type="hidden" name="source" value={source} />
          <input type="hidden" name="publicId" value={publicId} />
          <input type="hidden" name="organizationId" value={org?.id ?? ""} />
          <input type="hidden" name="freeDonationCents" value={freeDonationCents} />
          <input type="hidden" name="platformTipCents" value={tip} />
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-semibold">E-mail (facultatif)</span>
            <input type="email" name="donorEmail" value={email} onChange={(ev) => setEmail(ev.target.value)} placeholder="Pour recevoir votre reçu"
              className="min-h-12 rounded-2xl border-[1.5px] border-ink-900/30 bg-white px-4 py-2.5 outline-none focus:border-brand-600" />
          </label>
          <button type="submit" disabled={!split || !payment.paymentsOpen || pending}
            className={buttonClass("primary", "min-h-14 w-full text-lg")}>
            {pending ? "Redirection vers le paiement…" : <>Payer {split ? formatCents(split.grossCents) : ""} <Arrow /></>}
          </button>
          {state?.message && <p role="alert" className="text-center text-sm text-danger-700">{state.message}</p>}
          <p className="text-center text-sm text-ink-700">
            {payment.paymentsOpen
              ? "Paiement sécurisé par Stripe : carte, Apple Pay, Google Pay. Mode test : aucun argent réel."
              : "Ce vendeur n’a pas encore activé les paiements."}
          </p>
        </form>
      </Card>
    </div>
  );
}
