import { Suspense } from "react";
import { formatDate } from "@/components/dashboard/ContributionTable";
import { Card } from "@/components/ui/Card";
import { groupContributions } from "@/lib/contributions/aggregate";
import { formatCents } from "@/lib/money/parse";
import { formatCount } from "@/lib/organizations/content";
import { loadMySpace } from "../_components/data";
import { Header, Loading, NoContributionYet } from "../_components/Ui";

async function Artists() {
  const { contributions } = await loadMySpace();
  const groups = groupContributions(contributions, "professional");
  const kind = new Map(contributions.map((c) => [c.professionalId, c.professionalKind]));
  return (
    <>
      <Header title="Mes artistes et commerçants" />
      <p className="max-w-2xl text-sm text-ink-700">Les créateurs et commerces engagés chez qui vous avez acheté, et ce que vos achats ont permis de reverser.</p>
      {groups.length === 0 ? <NoContributionYet /> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((g) => (
            <Card key={g.key} className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-700 text-lg font-extrabold text-white" aria-hidden="true">
                  {g.label.replace(/\[.*?\]\s*/, "").slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-bold text-ink-900">{g.label}</p>
                  <p className="text-xs font-semibold text-brand-600">{kind.get(g.key) === "merchant" ? "Commerçant" : "Artiste / créateur"}</p>
                </div>
              </div>
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-xl font-extrabold text-brand-700">♥ {formatCents(g.ngoTotalCents)}</p>
                  <p className="text-xs text-ink-500">reversés grâce à vos {formatCount(g.count)} achat{g.count > 1 ? "s" : ""}</p>
                </div>
                <p className="text-xs text-ink-500">Dernier achat<br />{formatDate(g.lastAt)}</p>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}

export default function ArtistsPage() {
  return <main className="flex max-w-5xl flex-col gap-6"><Suspense fallback={<Loading />}><Artists /></Suspense></main>;
}
