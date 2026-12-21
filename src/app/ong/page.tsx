import Link from "next/link";
import { Suspense } from "react";
import { ContributionTable } from "@/components/dashboard/ContributionTable";
import { EmptyState, SectionTitle } from "@/components/dashboard/EmptyState";
import { Icons, Kpi } from "@/components/dashboard/Kpi";
import { MonthlyBars } from "@/components/dashboard/MonthlyBars";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { computeTotals, monthlySeries, weeklySeries } from "@/lib/contributions/aggregate";
import { listOrganizationContributions } from "@/lib/contributions/queries";
import { formatCents } from "@/lib/money/parse";
import { requireOrganizationMember } from "@/lib/organizations/membership";
import { getMyOrganization } from "@/lib/organizations/queries";
import { Loading, NoOrganization, PageHeader, StatusBanners } from "./_components/Shared";

/** Dons affichés d’abord ; « Voir tous les dons » affiche la liste complète. */
const LIST_LIMIT = 10;

type View = "semaine" | "mois";

/**
 * Page unique de l’espace association : le total, une statistique par semaine ou par mois,
 * et la liste des dons reçus. Le reste (fiche, paiements) est dans le menu.
 */
async function Home({ view, all }: { view: View; all: boolean }) {
  const { user, org } = await requireOrganizationMember();
  if (!org) return <NoOrganization />;
  const [contributions, stripe] = await Promise.all([listOrganizationContributions(org.id), getMyOrganization(user.id)]);
  const now = new Date();
  const totals = computeTotals(contributions);
  const weeks = weeklySeries(contributions, 8, now);
  const months = monthlySeries(contributions, 6, now);
  const paymentsReady = Boolean(stripe?.stripe_details_submitted && stripe.stripe_transfers_active);

  return (
    <>
      <PageHeader eyebrow="Espace association" title={org.name}>
        {org.status === "validated" && <ButtonLink href="/ong/qr-code">Télécharger mon QR code</ButtonLink>}
        {org.status === "validated" && <ButtonLink href={`/associations/${org.slug}`} variant="secondary">Voir ma fiche publique</ButtonLink>}
      </PageHeader>
      <StatusBanners org={org} paymentsReady={paymentsReady} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 [&>*:first-child]:col-span-2 sm:[&>*:first-child]:col-span-1">
        <Kpi icon={Icons.heart} value={formatCents(totals.ngoTotalCents)} label="Total reçu" />
        <Kpi icon={Icons.calendar} value={formatCents(weeks[weeks.length - 1].cents)} label="Cette semaine" />
        <Kpi icon={Icons.calendar} value={formatCents(months[months.length - 1].cents)} label="Ce mois-ci" />
      </div>

      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold">Dons reçus</h2>
          <nav aria-label="Période" className="flex rounded-full bg-brand-50 p-1 text-sm font-semibold">
            <PeriodLink href={all ? "/ong?tous=1" : "/ong"} active={view === "semaine"}>Par semaine</PeriodLink>
            <PeriodLink href={all ? "/ong?vue=mois&tous=1" : "/ong?vue=mois"} active={view === "mois"}>Par mois</PeriodLink>
          </nav>
        </div>
        {view === "semaine"
          ? <MonthlyBars points={weeks} caption="8 dernières semaines (semaine commençant le lundi)" />
          : <MonthlyBars points={months} caption="6 derniers mois" />}
      </Card>

      <section className="flex flex-col gap-3">
        <SectionTitle aside={contributions.length > 0 && (
          // Téléchargement d’un fichier (route.ts), pas une page : <a> voulu.
          <a href="/ong/export" download>Télécharger (Excel) ↓</a>
        )}>Liste des dons</SectionTitle>
        {contributions.length === 0 ? (
          <EmptyState title="Aucun don pour l’instant">
            Dès qu’un client achète chez un artiste ou un commerçant qui vous soutient, le don apparaît ici.
          </EmptyState>
        ) : (
          <>
            <ContributionTable items={all ? contributions : contributions.slice(0, LIST_LIMIT)} view="ong" />
            {!all && contributions.length > LIST_LIMIT && (
              <Link href={view === "mois" ? "/ong?vue=mois&tous=1" : "/ong?tous=1"} scroll={false}
                className="self-center text-sm font-semibold text-brand-600 hover:text-brand-700">
                Voir tous les dons ({contributions.length})
              </Link>
            )}
            <p className="text-xs text-ink-500">Les donateurs restent anonymes.</p>
          </>
        )}
      </section>
    </>
  );
}

function PeriodLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} scroll={false} aria-current={active ? "page" : undefined}
      className={`rounded-full px-4 py-1.5 transition ${active ? "bg-white text-brand-700 shadow-sm" : "text-ink-500 hover:text-ink-900"}`}>
      {children}
    </Link>
  );
}

async function HomeWithView({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  return <Home view={sp.vue === "mois" ? "mois" : "semaine"} all={sp.tous === "1"} />;
}

export default function OngHome({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <main className="flex max-w-5xl flex-col gap-6">
      <Suspense fallback={<Loading />}><HomeWithView searchParams={searchParams} /></Suspense>
    </main>
  );
}
