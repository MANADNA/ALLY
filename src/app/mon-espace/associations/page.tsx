import Link from "next/link";
import { Suspense } from "react";
import { CauseCard } from "@/components/dashboard/CauseCard";
import { SectionTitle } from "@/components/dashboard/EmptyState";
import { groupContributions } from "@/lib/contributions/aggregate";
import { formatCents } from "@/lib/money/parse";
import { listValidatedOrganizations } from "@/lib/organizations/posts";
import { loadMySpace } from "../_components/data";
import { Header, Loading } from "../_components/Ui";

async function Organizations() {
  const { contributions } = await loadMySpace();
  const byOrg = groupContributions(contributions, "organization");
  const ids = byOrg.map((g) => g.key);
  const [supported, discover] = await Promise.all([
    listValidatedOrganizations({ ids, limit: 100 }),
    listValidatedOrganizations({ excludeIds: ids, limit: 9 }),
  ]);
  return (
    <>
      <Header title="Associations" />
      {supported.length > 0 && (
        <section className="flex flex-col gap-3">
          <SectionTitle>Celles que vous soutenez</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {supported.map((o) => {
              const g = byOrg.find((x) => x.key === o.id);
              return <CauseCard key={o.id} org={o} caption={g ? `♥ ${formatCents(g.ngoTotalCents)} · ${g.count} achat${g.count > 1 ? "s" : ""}` : undefined} />;
            })}
          </div>
        </section>
      )}
      <section className="flex flex-col gap-3">
        <SectionTitle aside={<Link href="/associations">Toute la bibliothèque →</Link>}>Découvrir de nouvelles causes</SectionTitle>
        <p className="text-sm text-ink-500">Associations vérifiées par notre équipe. Choisissez-les au moment de payer chez un artiste ou un commerçant partenaire.</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{discover.map((o) => <CauseCard key={o.id} org={o} />)}</div>
      </section>
    </>
  );
}

export default function OrganizationsPage() {
  return <main className="flex max-w-5xl flex-col gap-6"><Suspense fallback={<Loading />}><Organizations /></Suspense></main>;
}
