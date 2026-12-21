import Link from "next/link";
import { Suspense } from "react";
import { PrintButton } from "@/components/PrintButton";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Logo } from "@/components/ui/Logo";
import { APP_NAME } from "@/config/app";
import { attestationSummary, formatDay, parisDate, parsePeriod } from "@/lib/contributions/attestation";
import { listOrganizationContributions } from "@/lib/contributions/queries";
import { formatCents } from "@/lib/money/parse";
import { formatCount } from "@/lib/organizations/content";
import { requireOrganizationMember } from "@/lib/organizations/membership";
import { Loading, NoOrganization } from "../_components/Shared";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const input = "rounded-xl border border-brand-100 bg-white px-3 py-2 text-sm outline-none focus:border-brand-400";

/**
 * Attestation de reversement : ce que l'association a reçu par la plateforme sur une période.
 * Sert de preuve aux clients et aux vendeurs. Imprimable / PDF.
 */
async function Attestation({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { org } = await requireOrganizationMember();
  if (!org) return <NoOrganization />;
  const now = new Date();
  const period = parsePeriod({ du: one(sp.du), au: one(sp.au), periode: one(sp.periode) }, now);
  const s = attestationSummary(await listOrganizationContributions(org.id), period);
  const reference = `ATT-${org.slug}-${period.from.replaceAll("-", "")}-${period.to.replaceAll("-", "")}`;

  return (
    <>
      <div className="flex flex-col gap-4 print:hidden">
        <Link href="/ong/documents" className="text-sm font-semibold text-brand-600">← Mes documents</Link>
        <Card className="flex flex-col gap-3">
          <p className="font-bold">Période</p>
          <div className="flex flex-wrap gap-2 text-sm font-semibold">
            <Link className="rounded-full bg-brand-50 px-3 py-1.5 text-brand-700 hover:bg-brand-100" href="/ong/attestation">Cette année</Link>
            <Link className="rounded-full bg-brand-50 px-3 py-1.5 text-brand-700 hover:bg-brand-100" href="/ong/attestation?periode=mois-dernier">Mois dernier</Link>
            <Link className="rounded-full bg-brand-50 px-3 py-1.5 text-brand-700 hover:bg-brand-100" href="/ong/attestation?periode=annee-derniere">Année dernière</Link>
          </div>
          <form className="flex flex-wrap items-end gap-2" action="/ong/attestation">
            <label className="flex flex-col gap-1 text-sm">Du<input type="date" name="du" defaultValue={period.from} className={input} /></label>
            <label className="flex flex-col gap-1 text-sm">Au<input type="date" name="au" defaultValue={period.to} className={input} /></label>
            <Button type="submit" variant="secondary">Afficher</Button>
          </form>
        </Card>
        <div className="flex justify-end"><PrintButton /></div>
      </div>

      <Card className="flex flex-col gap-6 p-8 print:border-0 print:p-0 print:shadow-none">
        <div className="flex items-start justify-between gap-4">
          <Logo />
          <p className="text-right text-xs text-ink-500">Réf. {reference}<br />Document généré le {formatDay(parisDate(now))}</p>
        </div>
        <div>
          <h1 className="text-2xl font-extrabold">Attestation de reversement</h1>
          <p className="mt-1 text-ink-700">du {formatDay(period.from)} au {formatDay(period.to)}</p>
        </div>
        <p className="text-ink-700">
          {APP_NAME} atteste que l’association <b>{org.name}</b> a reçu, par l’intermédiaire de sa plateforme de paiement solidaire,
          la somme de :
        </p>
        <p className="rounded-2xl bg-brand-50 px-5 py-4 text-3xl font-extrabold text-brand-700">{formatCents(s.ngoTotalCents)}</p>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr]">
          <dt className="text-sm text-ink-500">Nombre de paiements solidaires</dt><dd className="font-semibold">{formatCount(s.count)}</dd>
          <dt className="text-sm text-ink-500">Dont part reversée par les vendeurs</dt><dd className="font-semibold">{formatCents(s.sellersCents)}</dd>
          <dt className="text-sm text-ink-500">Dont dons libres des clients</dt><dd className="font-semibold">{formatCents(s.freeDonationCents)}</dd>
        </dl>
        {s.byProfessional.length > 0 && (
          <div className="flex flex-col gap-2">
            <h2 className="font-bold">Détail par artiste ou commerçant</h2>
            <table className="w-full text-sm">
              <thead><tr className="border-b border-brand-100 text-left text-ink-500"><th className="py-1.5 font-medium">Vendeur</th><th className="py-1.5 text-right font-medium">Paiements</th><th className="py-1.5 text-right font-medium">Reversé</th></tr></thead>
              <tbody>
                {s.byProfessional.map((g) => (
                  <tr key={g.key} className="border-b border-brand-50"><td className="py-1.5">{g.label}</td><td className="py-1.5 text-right">{formatCount(g.count)}</td><td className="py-1.5 text-right font-semibold">{formatCents(g.ngoTotalCents)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-xs text-ink-500">
          Montants figés au moment de chaque paiement et reversés à l’association via Stripe Connect. Les paiements remboursés sans part
          pour l’association sont exclus. Les donateurs restent anonymes. Ce document n’est pas un reçu fiscal.
        </p>
      </Card>
    </>
  );
}

export default function AttestationPage({ searchParams }: { searchParams: Promise<SP> }) {
  return <main className="flex max-w-3xl flex-col gap-4"><Suspense fallback={<Loading />}><Attestation searchParams={searchParams} /></Suspense></main>;
}
