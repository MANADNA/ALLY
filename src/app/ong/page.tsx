import Link from "next/link";
import { Suspense } from "react";
import { ContributionTable } from "@/components/dashboard/ContributionTable";
import { EmptyState, SectionTitle } from "@/components/dashboard/EmptyState";
import { Icons, Kpi } from "@/components/dashboard/Kpi";
import { MonthlyBars } from "@/components/dashboard/MonthlyBars";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { computeTotals, monthlySeries } from "@/lib/contributions/aggregate";
import { listOrganizationContributions } from "@/lib/contributions/queries";
import { formatCents } from "@/lib/money/parse";
import { formatCount } from "@/lib/organizations/content";
import { requireOrganizationMember } from "@/lib/organizations/membership";
import { listPosts, listProjects } from "@/lib/organizations/posts";
import { getMyOrganization } from "@/lib/organizations/queries";
import { Loading, NoOrganization, PageHeader, StatusBanners } from "./_components/Shared";

async function Home() {
  const { user, org } = await requireOrganizationMember();
  if (!org) return <NoOrganization />;
  const [contributions, projects, posts, stripe] = await Promise.all([
    listOrganizationContributions(org.id),
    listProjects([org.id], { publicOnly: true }),
    listPosts([org.id], { publicOnly: true, limit: 100 }),
    getMyOrganization(user.id),
  ]);
  const now = new Date();
  const totals = computeTotals(contributions);
  const series = monthlySeries(contributions, 6, now);
  const thisMonth = series[series.length - 1].cents;
  const paymentsReady = Boolean(stripe?.stripe_details_submitted && stripe.stripe_transfers_active);

  return (
    <>
      <PageHeader eyebrow="Espace association" title={org.name}>
        <ButtonLink href="/ong/projets" variant="secondary">Publier une actualité</ButtonLink>
        {org.status === "validated" && <ButtonLink href={`/associations/${org.slug}`} variant="ghost">Voir ma fiche publique →</ButtonLink>}
      </PageHeader>
      <StatusBanners org={org} paymentsReady={paymentsReady} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Kpi icon={Icons.heart} value={formatCents(totals.ngoTotalCents)} label="Reçus via la plateforme" />
        <Kpi icon={Icons.people} value={formatCount(totals.contributors)} label="Contributeurs" />
        <Kpi icon={Icons.calendar} value={formatCents(thisMonth)} label="Ce mois-ci" />
        <Kpi icon={Icons.palette} value={formatCount(totals.professionals)} label="Artistes et commerçants engagés" />
      </div>

      <Card><MonthlyBars points={series} caption="Dons reçus, 6 derniers mois" /></Card>

      <section className="flex flex-col gap-3">
        <SectionTitle aside={contributions.length > 0 && <Link href="/ong/dons">Tout voir →</Link>}>Derniers dons</SectionTitle>
        {contributions.length === 0 ? (
          <EmptyState title="Aucun don pour l’instant">
            Dès qu’un client achète chez un artiste ou un commerçant qui vous soutient, le don apparaît ici en temps réel.
          </EmptyState>
        ) : <ContributionTable items={contributions.slice(0, 5)} view="ong" />}
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        <QuickCard title="Projets en cours" value={formatCount(projects.filter((p) => p.status === "active").length)} href="/ong/projets" cta="Gérer mes projets" />
        <QuickCard title="Publications" value={formatCount(posts.filter((p) => !p.hidden).length)} href="/ong/impact" cta="Partager un résultat" />
        <QuickCard title="Preuves de reversement" value="Télécharger" href="/ong/preuves" cta="Voir les preuves" />
      </div>
    </>
  );
}

function QuickCard({ title, value, href, cta }: { title: string; value: string; href: string; cta: string }) {
  return (
    <Link href={href} className="group">
      <Card className="flex h-full flex-col gap-1 transition group-hover:-translate-y-0.5 group-hover:border-brand-300">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">{title}</p>
        <p className="text-xl font-extrabold text-ink-900">{value}</p>
        <p className="mt-auto pt-2 text-sm font-semibold text-brand-600">{cta} →</p>
      </Card>
    </Link>
  );
}

export default function OngHome() {
  return (
    <main className="flex max-w-5xl flex-col gap-6">
      <Suspense fallback={<Loading />}><Home /></Suspense>
    </main>
  );
}
