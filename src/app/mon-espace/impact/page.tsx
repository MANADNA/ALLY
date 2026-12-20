import { Suspense } from "react";
import { EmptyState, SectionTitle } from "@/components/dashboard/EmptyState";
import { MonthlyBars } from "@/components/dashboard/MonthlyBars";
import { PostCard } from "@/components/dashboard/PostCard";
import { Card } from "@/components/ui/Card";
import { computeTotals, groupContributions, monthlySeries } from "@/lib/contributions/aggregate";
import { formatCents } from "@/lib/money/parse";
import { formatCount } from "@/lib/organizations/content";
import { listPosts, listValidatedOrganizations } from "@/lib/organizations/posts";
import { loadMySpace } from "../_components/data";
import { Header, Loading, NoContributionYet } from "../_components/Ui";

async function Impact() {
  const { contributions } = await loadMySpace();
  const totals = computeTotals(contributions);
  const byOrg = groupContributions(contributions, "organization");
  const ids = byOrg.map((g) => g.key);
  const [results, orgs] = await Promise.all([
    listPosts(ids, { publicOnly: true, kinds: ["result"], limit: 20 }),
    listValidatedOrganizations({ ids, limit: 100 }),
  ]);
  const orgName = new Map(orgs.map((o) => [o.id, o.name]));
  if (contributions.length === 0) return <><Header title="Mon impact" /><NoContributionYet /></>;
  return (
    <>
      <Header title="Mon impact" />
      <Card className="bg-gradient-to-br from-brand-600 to-brand-800 text-white">
        <p className="text-sm font-semibold text-brand-100">Grâce à vos achats solidaires</p>
        <p className="mt-1 text-4xl font-extrabold">{formatCents(totals.ngoTotalCents)}</p>
        <p className="text-sm text-brand-100">reversés à {formatCount(totals.organizations)} association{totals.organizations > 1 ? "s" : ""}, en {formatCount(totals.count)} achat{totals.count > 1 ? "s" : ""}.</p>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card><MonthlyBars points={monthlySeries(contributions, 6, new Date())} caption="Montant reversé grâce à vous, 6 derniers mois" /></Card>
        <Card className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold text-ink-700">Par association</h2>
          <ul className="flex flex-col gap-3">
            {byOrg.map((g) => (
              <li key={g.key} className="flex flex-col gap-1">
                <div className="flex justify-between gap-3 text-sm"><span className="truncate font-semibold">{g.label}</span><span className="font-bold">{formatCents(g.ngoTotalCents)}</span></div>
                <div className="h-2 rounded-full bg-brand-50">
                  <div className="h-2 rounded-full bg-brand-500" style={{ width: `${Math.max(2, Math.round((g.ngoTotalCents / Math.max(totals.ngoTotalCents, 1)) * 100))}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <section className="flex flex-col gap-3">
        <SectionTitle>Résultats des projets que vous soutenez</SectionTitle>
        {results.length === 0 ? (
          <EmptyState title="Pas encore de résultat publié">Dès qu’une association que vous soutenez partage un résultat concret, il apparaît ici.</EmptyState>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">{results.map((p) => <PostCard key={p.id} post={p} organizationName={orgName.get(p.organization_id)} />)}</div>
        )}
      </section>
    </>
  );
}

export default function ImpactPage() {
  return <main className="flex max-w-5xl flex-col gap-6"><Suspense fallback={<Loading />}><Impact /></Suspense></main>;
}
