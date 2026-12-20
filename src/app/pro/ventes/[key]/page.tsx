import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PrintButton } from "@/components/pro/PrintButton";
import { saleDate, SaleStatusBadge } from "@/components/pro/SalesTable";
import { Card } from "@/components/ui/Card";
import { Logo } from "@/components/ui/Logo";
import { APP_NAME } from "@/config/app";
import { requireProfessional } from "@/lib/encashments/queries";
import { formatBps, formatCents } from "@/lib/money/parse";
import { getMySale } from "@/lib/pro-dashboard/queries";

function Row({ label, value, strong = false, accent = false }: { label: string; value: string; strong?: boolean; accent?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-4 py-2.5 ${strong ? "font-bold" : ""}`}>
      <span className={strong ? "text-ink-900" : "text-ink-700"}>{label}</span>
      <span className={`tabular-nums ${accent ? "text-brand-700" : ""}`}>{value}</span>
    </div>
  );
}

async function Detail({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const { pro } = await requireProfessional();
  const s = await getMySale(pro.id, key);
  if (!s) notFound();
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/pro/ventes" className="text-sm font-semibold text-brand-600">← Ventes</Link>
        <PrintButton label="Télécharger le justificatif (PDF)" />
      </div>
      <Card className="flex flex-col gap-5 p-6 sm:p-8 print:border-0 print:shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <Logo size="sm" />
          <div className="text-right text-xs text-ink-500">
            <p>Justificatif de vente</p>
            <p className="font-mono">{s.key}</p>
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-extrabold">{s.encashmentTitle}</h1>
          <p className="text-sm text-ink-500">{pro.public_name} · {saleDate(s.createdAt)}</p>
          <div className="mt-1"><SaleStatusBadge status={s.status} /></div>
        </div>

        <div className="divide-y divide-brand-50 text-sm">
          <Row label="Prix de vente" value={formatCents(s.priceCents)} />
          {s.freeDonationCents > 0 && <Row label="Don libre du client" value={formatCents(s.freeDonationCents)} />}
          {s.platformTipCents > 0 && <Row label={`Contribution volontaire à ${APP_NAME}`} value={formatCents(s.platformTipCents)} />}
          <Row label="Payé par le client" value={formatCents(s.grossCents)} strong />
        </div>

        <div className="rounded-2xl bg-brand-50 p-4 text-sm">
          <p className="mb-1 font-bold text-brand-700">♥ Reversé à {s.organizationName}</p>
          <div className="divide-y divide-brand-100">
            <Row label={`Part de la vente (${formatBps(s.ngoShareBps)})`} value={formatCents(s.ngoTotalCents - s.freeDonationCents - s.professionalContributionCents)} />
            {s.professionalContributionCents > 0 && <Row label="Votre contribution" value={formatCents(s.professionalContributionCents)} />}
            {s.freeDonationCents > 0 && <Row label="Don libre du client" value={formatCents(s.freeDonationCents)} />}
            <Row label="Total reversé" value={formatCents(s.ngoTotalCents)} strong accent />
          </div>
        </div>

        <div className="divide-y divide-brand-50 text-sm">
          <Row label="Votre revenu net" value={formatCents(s.professionalNetCents)} strong />
        </div>
        <p className="text-xs text-ink-500">
          Montants figés au moment du paiement. Les frais Stripe sont pris en charge par {APP_NAME}.
          Ce justificatif n’est pas un reçu fiscal.
        </p>
      </Card>
    </>
  );
}

export default function SalePage({ params }: { params: Promise<{ key: string }> }) {
  return (
    <main className="flex max-w-2xl flex-col gap-5">
      <Suspense fallback={<p className="text-ink-500">Chargement…</p>}><Detail params={params} /></Suspense>
    </main>
  );
}
