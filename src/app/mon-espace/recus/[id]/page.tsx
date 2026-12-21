import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PrintButton } from "@/components/PrintButton";
import { formatDate } from "@/components/dashboard/ContributionTable";
import { Card } from "@/components/ui/Card";
import { Logo } from "@/components/ui/Logo";
import { APP_NAME } from "@/config/app";
import { STATUS_LABELS, receiptEligibleCents } from "@/lib/contributions/aggregate";
import { formatCents } from "@/lib/money/parse";
import { loadMySpace } from "../../_components/data";
import { Loading } from "../../_components/Ui";

/** Justificatif de paiement solidaire (ce n’est pas un reçu fiscal : seul l’organisme habilité peut en émettre un). */
async function Receipt({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { contributions } = await loadMySpace();
  const c = contributions.find((x) => `${x.source}-${x.id}` === id);
  if (!c) notFound();
  const eligible = receiptEligibleCents(c);
  const saleShare = c.ngoTotalCents - c.freeDonationCents - c.professionalContributionCents;
  const rows: [string, string][] = [
    ["Date", formatDate(c.createdAt, true)],
    ["Achat", `${c.encashmentTitle} · ${c.professionalName}`],
    ["Prix", formatCents(c.priceCents)],
    ...(c.freeDonationCents > 0 ? [["Votre don libre", formatCents(c.freeDonationCents)] as [string, string]] : []),
    ...(c.platformTipCents > 0 ? [[`Contribution facultative à ${APP_NAME}`, formatCents(c.platformTipCents)] as [string, string]] : []),
    ["Total payé", formatCents(c.grossCents)],
    ["Statut", STATUS_LABELS[c.status]],
  ];
  return (
    <>
      <div className="flex items-center justify-between print:hidden">
        <Link href="/mon-espace/contributions" className="text-sm font-semibold text-brand-600">← Mes contributions</Link>
        <PrintButton />
      </div>
      <Card className="flex flex-col gap-6 p-8 print:border-0 print:shadow-none">
        <div className="flex items-start justify-between gap-4">
          <Logo />
          <p className="text-right text-xs text-ink-500">Réf. {c.id}</p>
        </div>
        <h1 className="text-2xl font-extrabold">Justificatif de paiement solidaire</h1>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-[auto_1fr]">
          {rows.map(([k, v]) => (
            <div key={k} className="contents"><dt className="text-sm text-ink-500">{k}</dt><dd className="font-semibold text-ink-900">{v}</dd></div>
          ))}
        </dl>
        <div className="rounded-2xl bg-brand-50 p-4">
          <p className="font-bold text-brand-700">♥ {formatCents(c.ngoTotalCents)} reversés à {c.organizationName}</p>
          <p className="mt-1 text-sm text-ink-700">
            dont {formatCents(saleShare)} pris sur le prix par le vendeur
            {c.professionalContributionCents > 0 && <>, {formatCents(c.professionalContributionCents)} offerts par le vendeur</>}
            {c.freeDonationCents > 0 && <> et {formatCents(c.freeDonationCents)} de don libre de votre part</>}.
          </p>
        </div>
        <p className="text-sm text-ink-700">
          {eligible > 0
            ? <>Votre don libre de <b>{formatCents(eligible)}</b> peut ouvrir droit à un reçu fiscal : l’association {c.organizationName} est habilitée à en délivrer.
              {" "}<Link href={`/mon-espace/recus-fiscaux/${c.id}`} className="font-semibold text-brand-600 underline print:no-underline">Obtenir mon reçu fiscal</Link>. Ce justificatif-ci n’est pas un reçu fiscal.</>
            : <>Ce document n’est pas un reçu fiscal. Seuls les dons libres à une association habilitée peuvent en ouvrir le droit.</>}
        </p>
      </Card>
    </>
  );
}

export default function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  return <main className="flex max-w-3xl flex-col gap-4"><Suspense fallback={<Loading />}><Receipt params={params} /></Suspense></main>;
}
