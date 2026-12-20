import { Suspense } from "react";
import { ContributionTable } from "@/components/dashboard/ContributionTable";
import { SectionTitle } from "@/components/dashboard/EmptyState";
import { Icons, Kpi } from "@/components/dashboard/Kpi";
import { Card } from "@/components/ui/Card";
import { computeTotals, receiptEligibleCents } from "@/lib/contributions/aggregate";
import { formatCents } from "@/lib/money/parse";
import { formatCount } from "@/lib/organizations/content";
import { loadMySpace } from "../_components/data";
import { Header, Loading, NoContributionYet } from "../_components/Ui";

async function Contributions() {
  const { contributions } = await loadMySpace();
  const totals = computeTotals(contributions);
  const eligible = contributions.filter((c) => receiptEligibleCents(c) > 0);
  return (
    <>
      <Header title="Mes contributions" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3">
        <Kpi icon={Icons.bag} value={formatCents(totals.grossCents)} label={`Payés en ${formatCount(totals.count)} achat${totals.count > 1 ? "s" : ""}`} />
        <Kpi icon={Icons.heart} value={formatCents(totals.ngoTotalCents)} label="Reversés aux associations" />
        <Kpi icon={Icons.hand} value={formatCents(totals.freeDonationCents)} label="Dont vos dons libres" />
      </div>
      {contributions.length === 0 ? <NoContributionYet /> : (
        <>
          <section className="flex flex-col gap-3">
            <SectionTitle>Historique</SectionTitle>
            <ContributionTable items={contributions} view="particulier" receiptHref={(c) => `/mon-espace/recus/${c.source}-${c.id}`} />
          </section>
          <Card className="flex flex-col gap-2">
            <h2 className="text-lg font-bold">Reçus fiscaux</h2>
            {eligible.length === 0 ? (
              <p className="text-sm text-ink-700">
                Aucun de vos paiements n’ouvre droit à un reçu fiscal pour l’instant. Seuls vos <b>dons libres</b> à une association
                <b> habilitée</b> peuvent en bénéficier (la part d’un achat reversée par le vendeur n’est pas un don de votre part).
              </p>
            ) : (
              <>
                <p className="text-sm text-ink-700">
                  {formatCount(eligible.length)} paiement{eligible.length > 1 ? "s" : ""} contien{eligible.length > 1 ? "nent" : "t"} un don libre à une association habilitée,
                  pour un total de <b>{formatCents(eligible.reduce((a, c) => a + receiptEligibleCents(c), 0))}</b>.
                  Ouvrez le justificatif de chacun : il indique comment obtenir le reçu fiscal auprès de l’association.
                </p>
              </>
            )}
          </Card>
        </>
      )}
    </>
  );
}

export default function ContributionsPage() {
  return <main className="flex max-w-5xl flex-col gap-6"><Suspense fallback={<Loading />}><Contributions /></Suspense></main>;
}
