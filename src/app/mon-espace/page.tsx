import Link from "next/link";
import { Suspense } from "react";
import { CauseCard } from "@/components/dashboard/CauseCard";
import { ContributionTable } from "@/components/dashboard/ContributionTable";
import { SectionTitle } from "@/components/dashboard/EmptyState";
import { Icons, Kpi } from "@/components/dashboard/Kpi";
import { ButtonLink } from "@/components/ui/Button";
import { computeTotals, groupContributions } from "@/lib/contributions/aggregate";
import { formatCents } from "@/lib/money/parse";
import { formatCount } from "@/lib/organizations/content";
import { listValidatedOrganizations } from "@/lib/organizations/posts";
import { firstName, loadMySpace } from "./_components/data";
import { Header, Loading, NoContributionYet } from "./_components/Ui";

/** Accueil du particulier : 3 chiffres, 2 actions, les derniers achats et les causes soutenues. */
async function Home() {
  const { user, contributions } = await loadMySpace();
  const totals = computeTotals(contributions);
  const byOrg = groupContributions(contributions, "organization");
  const supported = byOrg.length > 0 ? await listValidatedOrganizations({ ids: byOrg.map((g) => g.key), limit: 3 }) : [];
  const name = firstName(user.email);

  return (
    <>
      <Header eyebrow="Mon espace" title={name ? `Bonjour ${name} 👋` : "Bonjour 👋"} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <Kpi icon={Icons.heart} value={formatCents(totals.ngoTotalCents)} label="Reversés aux associations grâce à vous" />
        <Kpi icon={Icons.bag} value={formatCount(totals.count)} label="Achats solidaires" />
        <Kpi icon={Icons.hand} value={formatCount(totals.organizations)} label="Associations soutenues" />
      </div>
      <div className="flex flex-wrap gap-2">
        {contributions.length > 0 && <ButtonLink href="/mon-espace/contributions">Mes justificatifs</ButtonLink>}
        <ButtonLink href="/associations" variant={contributions.length > 0 ? "secondary" : "primary"}>Découvrir des associations</ButtonLink>
      </div>

      {contributions.length === 0 ? <NoContributionYet /> : (
        <>
          <section className="flex flex-col gap-3">
            <SectionTitle aside={contributions.length > 3 && <Link href="/mon-espace/contributions">Tout voir →</Link>}>Derniers achats</SectionTitle>
            <ContributionTable items={contributions.slice(0, 3)} view="particulier" receiptHref={(c) => `/mon-espace/recus/${c.source}-${c.id}`} />
          </section>
          {supported.length > 0 && (
            <section className="flex flex-col gap-3">
              <SectionTitle aside={byOrg.length > 3 && <Link href="/mon-espace/associations">Tout voir →</Link>}>Les causes que vous soutenez</SectionTitle>
              <div className="grid gap-4 sm:grid-cols-3">
                {supported.map((o) => {
                  const g = byOrg.find((x) => x.key === o.id);
                  return <CauseCard key={o.id} org={o} caption={g ? `♥ ${formatCents(g.ngoTotalCents)} grâce à vous` : undefined} />;
                })}
              </div>
            </section>
          )}
        </>
      )}
    </>
  );
}

export default function MySpaceHome() {
  return <main className="flex max-w-5xl flex-col gap-6"><Suspense fallback={<Loading />}><Home /></Suspense></main>;
}
