import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PrintButton } from "@/components/PrintButton";
import { formatDate } from "@/components/dashboard/ContributionTable";
import { Card } from "@/components/ui/Card";
import { Logo } from "@/components/ui/Logo";
import { APP_NAME } from "@/config/app";
import { PAYOUT_STATUS } from "@/lib/contributions/aggregate";
import { listOrganizationPayouts } from "@/lib/contributions/queries";
import { formatCents } from "@/lib/money/parse";
import { requireOrganizationMember } from "@/lib/organizations/membership";
import { Loading, NoOrganization } from "../../_components/Shared";

async function Proof({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { org } = await requireOrganizationMember();
  if (!org) return <NoOrganization />;
  const payout = (await listOrganizationPayouts(org.id)).find((p) => p.id === id);
  if (!payout) notFound();
  const rows: [string, string][] = [
    ["Bénéficiaire", org.name],
    ["Montant", formatCents(payout.amountCents)],
    ["Statut", PAYOUT_STATUS[payout.status].label],
    ["Date", formatDate(payout.createdAt, true)],
    ["Vente d’origine", `${payout.encashmentTitle} · ${payout.professionalName}`],
    ["Référence du virement Stripe", payout.stripeTransferId ?? "en attente"],
    ["Référence de la vente", payout.transactionId],
    ["Référence du versement", payout.id],
  ];
  return (
    <>
      <div className="flex items-center justify-between print:hidden">
        <Link href="/ong/preuves" className="text-sm font-semibold text-brand-600">← Toutes les preuves</Link>
        <PrintButton />
      </div>
      <Card className="flex flex-col gap-6 p-8 print:border-0 print:shadow-none">
        <div className="flex items-start justify-between gap-4">
          <Logo />
          <p className="text-right text-xs text-ink-500">Document généré le {formatDate(new Date().toISOString(), true)}</p>
        </div>
        <h1 className="text-2xl font-extrabold">Preuve de reversement</h1>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-[auto_1fr]">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-sm text-ink-500">{k}</dt>
              <dd className="break-all font-semibold text-ink-900">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs text-ink-500">
          Ce virement a été effectué par {APP_NAME} via Stripe Connect au titre de la part solidaire d’une vente.
          La référence Stripe permet de le retrouver dans votre tableau de bord Stripe.
        </p>
      </Card>
    </>
  );
}

export default function ProofPage({ params }: { params: Promise<{ id: string }> }) {
  return <main className="flex max-w-3xl flex-col gap-4"><Suspense fallback={<Loading />}><Proof params={params} /></Suspense></main>;
}
