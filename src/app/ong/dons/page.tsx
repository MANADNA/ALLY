import { Suspense } from "react";
import { ContributionTable } from "@/components/dashboard/ContributionTable";
import { EmptyState, SectionTitle } from "@/components/dashboard/EmptyState";
import { Icons, Kpi } from "@/components/dashboard/Kpi";
import { Card } from "@/components/ui/Card";
import { buttonClass } from "@/components/ui/Button";
import { computeTotals, groupContributions, type Group } from "@/lib/contributions/aggregate";
import { listOrganizationContributions } from "@/lib/contributions/queries";
import { formatCents } from "@/lib/money/parse";
import { formatCount } from "@/lib/organizations/content";
import { requireOrganizationMember } from "@/lib/organizations/membership";
import { Loading, NoOrganization, PageHeader } from "../_components/Shared";

async function Donations() {
  const { org } = await requireOrganizationMember();
  if (!org) return <NoOrganization />;
  const items = await listOrganizationContributions(org.id);
  const totals = computeTotals(items);
  return (
    <>
      <PageHeader title="Dons reçus">
        {items.length > 0 && (
          // Lien de téléchargement direct (fichier CSV), pas une navigation.
          <a href="/ong/export" className={buttonClass("secondary")} download>Exporter (CSV)</a>
        )}
      </PageHeader>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3">
        <Kpi icon={Icons.heart} value={formatCents(totals.ngoTotalCents)} label="Total reçu" />
        <Kpi icon={Icons.bag} value={formatCount(totals.count)} label="Ventes solidaires" />
        <Kpi icon={Icons.hand} value={formatCents(totals.freeDonationCents)} label="Dont dons libres des clients" />
      </div>
      {items.length === 0 ? (
        <EmptyState title="Aucun don reçu pour l’instant">
          Les dons s’affichent ici en temps réel, avec le détail par artiste, commerçant et campagne.
          Partagez votre fiche aux commerçants et artistes de votre réseau pour qu’ils vous choisissent.
        </EmptyState>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <Breakdown title="Par artiste ou commerçant" groups={groupContributions(items, "professional")} />
            <Breakdown title="Par campagne (œuvre, produit, encaissement)" groups={groupContributions(items, "encashment")} />
          </div>
          <section className="flex flex-col gap-3">
            <SectionTitle>Tous les dons</SectionTitle>
            <ContributionTable items={items} view="ong" />
            <p className="text-xs text-ink-500">
              « Payé » : paiement confirmé, en attente de répartition. « Payé et réparti » : votre part vous a été virée.
              Les donateurs restent anonymes, sauf accord explicite de leur part.
            </p>
          </section>
        </>
      )}
    </>
  );
}

function Breakdown({ title, groups }: { title: string; groups: Group[] }) {
  const max = Math.max(...groups.map((g) => g.ngoTotalCents), 1);
  return (
    <Card className="flex flex-col gap-3">
      <h2 className="font-bold">{title}</h2>
      <ul className="flex flex-col gap-3">
        {groups.slice(0, 8).map((g) => (
          <li key={g.key} className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate font-semibold text-ink-900">{g.label}</span>
              <span className="shrink-0 font-bold text-ink-900">{formatCents(g.ngoTotalCents)}</span>
            </div>
            <div className="h-2 rounded-full bg-brand-50">
              <div className="h-2 rounded-full bg-brand-500" style={{ width: `${Math.max(2, Math.round((g.ngoTotalCents / max) * 100))}%` }} />
            </div>
            <span className="text-xs text-ink-500">{formatCount(g.count)} vente{g.count > 1 ? "s" : ""}</span>
          </li>
        ))}
      </ul>
      {groups.length > 8 && <p className="text-xs text-ink-500">Et {groups.length - 8} autres : voir l’export CSV.</p>}
    </Card>
  );
}

export default function DonationsPage() {
  return <main className="flex max-w-5xl flex-col gap-6"><Suspense fallback={<Loading />}><Donations /></Suspense></main>;
}
