import Link from "next/link";
import { Suspense } from "react";
import { formatDate } from "@/components/dashboard/ContributionTable";
import { EmptyState, SectionTitle } from "@/components/dashboard/EmptyState";
import { Icons, Kpi } from "@/components/dashboard/Kpi";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { PAYOUT_STATUS } from "@/lib/contributions/aggregate";
import { listOrganizationContributions, listOrganizationPayouts } from "@/lib/contributions/queries";
import { formatCents } from "@/lib/money/parse";
import { requireOrganizationMember } from "@/lib/organizations/membership";
import { Loading, NoOrganization, PageHeader } from "../_components/Shared";

async function Proofs() {
  const { org } = await requireOrganizationMember();
  if (!org) return <NoOrganization />;
  const [payouts, contributions] = await Promise.all([listOrganizationPayouts(org.id), listOrganizationContributions(org.id)]);
  const paid = payouts.filter((p) => p.status === "paid" || p.status === "in_transit");
  const waiting = contributions.filter((c) => c.source === "checkout");
  return (
    <>
      <PageHeader title="Preuves de reversement">
        {contributions.length > 0 && <a href="/ong/export" className={buttonClass("secondary")} download>Exporter tous les dons (CSV)</a>}
      </PageHeader>
      <p className="max-w-2xl text-sm text-ink-700">
        Chaque vente solidaire donne lieu à un virement Stripe vers votre compte. Téléchargez ici la preuve de chaque virement
        pour votre comptabilité et vos rapports aux donateurs.
      </p>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-2">
        <Kpi icon={Icons.doc} value={formatCents(paid.reduce((a, p) => a + p.amountCents, 0))} label="Virés sur votre compte" />
        <Kpi icon={Icons.calendar} value={formatCents(waiting.reduce((a, c) => a + c.ngoTotalCents, 0))} label="Payés par les clients, virement à venir" />
      </div>
      <section className="flex flex-col gap-3">
        <SectionTitle>Virements</SectionTitle>
        {payouts.length === 0 ? (
          <EmptyState title="Aucun virement pour l’instant">
            Les virements partent automatiquement après chaque paiement confirmé, une fois votre compte Stripe activé
            (Paramètres → Paiements). Chaque virement aura sa preuve téléchargeable ici.
          </EmptyState>
        ) : (
          <div className="overflow-hidden rounded-[var(--radius-card)] border border-brand-100 bg-white">
            <ul className="divide-y divide-brand-50">
              {payouts.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 sm:flex-nowrap">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-ink-900">{p.professionalName} <span className="font-normal text-ink-500">· {p.encashmentTitle}</span></p>
                    <p className="text-xs text-ink-500">{formatDate(p.createdAt, true)}</p>
                  </div>
                  <Badge tone={PAYOUT_STATUS[p.status].tone}>{PAYOUT_STATUS[p.status].label}</Badge>
                  <p className="font-extrabold text-ink-900">{formatCents(p.amountCents)}</p>
                  <Link href={`/ong/preuves/${p.id}`} className="text-xs font-semibold text-brand-600 underline">Preuve</Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </>
  );
}

export default function ProofsPage() {
  return <main className="flex max-w-5xl flex-col gap-6"><Suspense fallback={<Loading />}><Proofs /></Suspense></main>;
}
