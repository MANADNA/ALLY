import Link from "next/link";
import { Suspense } from "react";
import { Kpi } from "@/components/pro/Kpi";
import { EmptyState, PageHeader } from "@/components/pro/PageHeader";
import { SalesTable } from "@/components/pro/SalesTable";
import { ButtonLink, buttonClass } from "@/components/ui/Button";
import { requireProfessional } from "@/lib/encashments/queries";
import { formatCents } from "@/lib/money/parse";
import { listMySales } from "@/lib/pro-dashboard/queries";
import { filterByPeriod, parsePeriod, PERIODS, summarize } from "@/lib/pro-dashboard/sales";

async function Sales({ searchParams }: { searchParams: Promise<{ periode?: string }> }) {
  const period = parsePeriod((await searchParams).periode);
  const { pro } = await requireProfessional();
  const sales = filterByPeriod(await listMySales(pro.id), period);
  const s = summarize(sales);
  const confirming = sales.some((x) => x.status === "confirming");
  return (
    <>
      <PageHeader title="Ventes" intro="Chaque vente avec sa répartition exacte, figée au moment du paiement.">
        <a href={`/pro/ventes/export?periode=${period}`} className={buttonClass("secondary")}>⬇ Exporter en CSV</a>
      </PageHeader>

      <nav className="flex flex-wrap gap-2" aria-label="Période">
        {PERIODS.map((p) => (
          <Link key={p.value} href={`/pro/ventes?periode=${p.value}`} aria-current={p.value === period ? "page" : undefined}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ring-1 ${p.value === period
              ? "bg-ink-900 text-white ring-ink-900" : "bg-white text-ink-700 ring-brand-100 hover:ring-brand-300"}`}>
            {p.label}
          </Link>
        ))}
      </nav>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi icon="card" value={String(s.count)} label={s.count > 1 ? "Ventes" : "Vente"} />
        <Kpi icon="chart" value={formatCents(s.revenueCents)} label="Chiffre d’affaires" />
        <Kpi icon="heart" value={formatCents(s.ngoTotalCents)} label="Reversés aux associations"
          hint={s.freeDonationCents > 0 ? `dont ${formatCents(s.freeDonationCents)} de dons de vos clients` : undefined} />
        <Kpi icon="home" value={formatCents(s.professionalNetCents)} label="Votre revenu net" hint="Frais Stripe pris en charge par la plateforme" />
      </div>

      {sales.length === 0 ? (
        <EmptyState title="Aucune vente sur cette période" text="Les ventes payées par carte, Apple Pay ou Google Pay apparaissent ici automatiquement.">
          <ButtonLink href="/pro/liens">Mes liens de paiement</ButtonLink>
        </EmptyState>
      ) : (
        <>
          <SalesTable sales={sales} />
          {confirming && (
            <p className="text-xs text-ink-500">« En confirmation » : le client a payé ; la confirmation définitive de Stripe arrive en quelques instants.</p>
          )}
        </>
      )}
    </>
  );
}

export default function SalesPage({ searchParams }: { searchParams: Promise<{ periode?: string }> }) {
  return (
    <main className="flex max-w-6xl flex-col gap-6">
      <Suspense fallback={<p className="text-ink-500">Chargement…</p>}><Sales searchParams={searchParams} /></Suspense>
    </main>
  );
}
