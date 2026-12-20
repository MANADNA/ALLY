import { Suspense } from "react";
import { SectionTitle } from "@/components/dashboard/EmptyState";
import { Icons, Kpi } from "@/components/dashboard/Kpi";
import { Card } from "@/components/ui/Card";
import { computeTotals } from "@/lib/contributions/aggregate";
import { listOrganizationContributions } from "@/lib/contributions/queries";
import { formatCents } from "@/lib/money/parse";
import { formatCount, impactByUnit } from "@/lib/organizations/content";
import { requireOrganizationMember } from "@/lib/organizations/membership";
import { listPosts, listProjects } from "@/lib/organizations/posts";
import { PostForm } from "../_components/Forms";
import { PostList } from "../_components/PostList";
import { Loading, NoOrganization, PageHeader } from "../_components/Shared";

async function Impact() {
  const { org } = await requireOrganizationMember();
  if (!org) return <NoOrganization />;
  const [contributions, results, projects] = await Promise.all([
    listOrganizationContributions(org.id),
    listPosts([org.id], { publicOnly: true, kinds: ["result"] }),
    listProjects([org.id], { publicOnly: true }),
  ]);
  const totals = computeTotals(contributions);
  const impact = impactByUnit(results);
  return (
    <>
      <PageHeader title="Impact" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3">
        <Kpi icon={Icons.heart} value={formatCents(totals.ngoTotalCents)} label="Collectés via la plateforme" />
        <Kpi icon={Icons.people} value={formatCount(totals.contributors)} label="Contributeurs" />
        <Kpi icon={Icons.spark} value={formatCount(projects.filter((p) => p.status === "completed").length)} label="Projets menés à bien" />
      </div>
      {impact.length > 0 && (
        <Card className="bg-gradient-to-br from-brand-600 to-brand-800 text-white">
          <p className="text-sm font-semibold text-brand-100">Grâce à vos soutiens</p>
          <div className="mt-3 flex flex-wrap gap-x-10 gap-y-4">
            {impact.map((i) => (
              <div key={i.unit}><p className="text-3xl font-extrabold">{formatCount(i.value)}</p><p className="text-sm text-brand-100">{i.unit}</p></div>
            ))}
          </div>
        </Card>
      )}
      <Card>
        <h2 className="mb-1 text-lg font-bold">Partager un résultat</h2>
        <p className="mb-4 text-sm text-ink-500">Un chiffre concret rassure vos soutiens : repas servis, enfants accompagnés, arbres plantés…</p>
        <PostForm kinds={["result"]} projects={projects.map((p) => ({ id: p.id, title: p.title }))} />
      </Card>
      <section className="flex flex-col gap-3">
        <SectionTitle>Résultats publiés</SectionTitle>
        <PostList posts={results} emptyTitle="Aucun résultat publié" emptyText="Vos résultats apparaîtront sur votre fiche publique et dans l’espace de vos soutiens." />
      </section>
    </>
  );
}

export default function ImpactPage() {
  return <main className="flex max-w-5xl flex-col gap-6"><Suspense fallback={<Loading />}><Impact /></Suspense></main>;
}
