import Link from "next/link";
import { Suspense } from "react";
import { CauseCard } from "@/components/dashboard/CauseCard";
import { EmptyState, SectionTitle } from "@/components/dashboard/EmptyState";
import { Icons, Kpi } from "@/components/dashboard/Kpi";
import { PostCard } from "@/components/dashboard/PostCard";
import { computeTotals, groupContributions } from "@/lib/contributions/aggregate";
import { formatCents } from "@/lib/money/parse";
import { formatCount } from "@/lib/organizations/content";
import { listPosts, listValidatedOrganizations } from "@/lib/organizations/posts";
import { firstName, loadMySpace } from "./_components/data";
import { Header, Loading, NoContributionYet } from "./_components/Ui";

async function Home() {
  const { user, contributions } = await loadMySpace();
  const totals = computeTotals(contributions);
  const byOrg = groupContributions(contributions, "organization");
  const supportedIds = byOrg.map((g) => g.key);
  const [supported, discover, news] = await Promise.all([
    listValidatedOrganizations({ ids: supportedIds, limit: 6 }),
    listValidatedOrganizations({ excludeIds: supportedIds, limit: 3 }),
    listPosts(supportedIds, { publicOnly: true, limit: 4 }),
  ]);
  const name = firstName(user.email);
  const orgName = new Map(supported.map((o) => [o.id, o.name]));

  return (
    <>
      <Header eyebrow="Mon espace" title={name ? `Bonjour ${name} 👋` : "Bonjour 👋"} />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3">
        <Kpi icon={Icons.bag} value={formatCount(totals.count)} label="Achats solidaires" />
        <Kpi icon={Icons.heart} value={formatCents(totals.ngoTotalCents)} label="Montant contribué aux associations" />
        <Kpi icon={Icons.hand} value={formatCount(totals.organizations)} label="Associations soutenues" />
      </div>

      {contributions.length === 0 ? <NoContributionYet /> : (
        <section className="flex flex-col gap-3">
          <SectionTitle aside={<Link href="/mon-espace/associations">Tout voir →</Link>}>Les causes que vous soutenez</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {supported.map((o) => {
              const g = byOrg.find((x) => x.key === o.id);
              return <CauseCard key={o.id} org={o} caption={g ? `♥ ${formatCents(g.ngoTotalCents)} grâce à vous` : undefined} />;
            })}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <SectionTitle aside={news.length > 0 && <Link href="/mon-espace/impact">Résultats →</Link>}>Nouvelles de vos associations</SectionTitle>
        {news.length === 0 ? (
          <EmptyState title="Pas encore d’actualité">Les projets, résultats et messages des associations que vous soutenez s’afficheront ici.</EmptyState>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">{news.map((p) => <PostCard key={p.id} post={p} organizationName={orgName.get(p.organization_id)} />)}</div>
        )}
      </section>

      {discover.length > 0 && (
        <section className="flex flex-col gap-3">
          <SectionTitle aside={<Link href="/associations">Bibliothèque →</Link>}>Découvrir de nouvelles causes</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-3">{discover.map((o) => <CauseCard key={o.id} org={o} />)}</div>
        </section>
      )}
    </>
  );
}

export default function MySpaceHome() {
  return <main className="flex max-w-5xl flex-col gap-6"><Suspense fallback={<Loading />}><Home /></Suspense></main>;
}
