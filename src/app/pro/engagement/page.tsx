import Link from "next/link";
import { Suspense } from "react";
import { Kpi } from "@/components/pro/Kpi";
import { EmptyState, PageHeader } from "@/components/pro/PageHeader";
import { saleDate } from "@/components/pro/SalesTable";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { listSelectableOrganizations, requireProfessional } from "@/lib/encashments/queries";
import { bpsToInput, centsToInput, formatBps, formatCents } from "@/lib/money/parse";
import { listMyPayouts, listMySales, listOrganizationsByIds, PAYOUT_STATUS_LABELS } from "@/lib/pro-dashboard/queries";
import { summarize, totalsByOrganization } from "@/lib/pro-dashboard/sales";
import { CommitmentForm } from "./CommitmentForm";

async function Engagement() {
  const { pro } = await requireProfessional();
  const [sales, payouts, selectable] = await Promise.all([listMySales(pro.id), listMyPayouts(pro.id), listSelectableOrganizations()]);
  const totals = totalsByOrganization(sales);
  const s = summarize(sales);
  const orgs = await listOrganizationsByIds(totals.map((t) => t.organizationId));
  const ngoPayouts = payouts.filter((p) => p.recipient_type === "organization");
  const paidToNgo = ngoPayouts.filter((p) => p.status === "paid").reduce((n, p) => n + p.amount_cents, 0);
  const contribution = totals.reduce((n, t) => n + t.professionalContributionCents, 0);
  const defaultOrg = selectable.find((o) => o.id === pro.default_organization_id);

  return (
    <>
      <PageHeader title="Mon engagement" intro="Ce que vos ventes reversent, à qui, et vos réglages de générosité par défaut." />

      <div className="grid gap-4 sm:grid-cols-3">
        <Kpi icon="heart" highlight value={formatCents(s.ngoTotalCents)} label="Total reversé" hint="Part des ventes, contributions et dons des clients" />
        <Kpi icon="star" value={formatCents(contribution)} label="Vos contributions fixes" />
        <Kpi icon="card" value={formatCents(paidToNgo)} label="Déjà virés aux associations" hint="Virements Stripe confirmés" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <div>
            <h2 className="font-bold">Associations soutenues</h2>
            <p className="text-sm text-ink-500">Chaque association a une page publique avec ses justificatifs.</p>
          </div>
          {totals.length === 0 ? (
            <p className="rounded-xl bg-surface px-4 py-3 text-sm text-ink-500">Vos reversements apparaîtront ici après votre première vente.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {totals.map((t) => {
                const org = orgs.get(t.organizationId);
                const pct = s.ngoTotalCents > 0 ? Math.round((t.ngoTotalCents * 100) / s.ngoTotalCents) : 0;
                return (
                  <li key={t.organizationId} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      {org ? <Link href={`/associations/${org.slug}`} className="font-semibold hover:text-brand-600">{t.organizationName}</Link>
                        : <span className="font-semibold">{t.organizationName}</span>}
                      <span className="font-bold tabular-nums text-brand-700">{formatCents(t.ngoTotalCents)}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-brand-50" aria-hidden="true">
                      <div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.max(pct, 2)}%` }} />
                    </div>
                    <p className="text-xs text-ink-500">{t.sales} vente{t.sales > 1 ? "s" : ""} · {pct} % de vos reversements</p>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="flex flex-col gap-4">
          <div>
            <h2 className="font-bold">Mon engagement par défaut</h2>
            <p className="text-sm text-ink-500">
              Actuellement : <b>{formatBps(pro.default_ngo_share_bps)}</b>
              {pro.default_contribution_cents > 0 && <> + <b>{formatCents(pro.default_contribution_cents)}</b></>}
              {defaultOrg && <> pour <b>{defaultOrg.name}</b></>}. Pré-rempli dans chaque nouveau lien ; vos liens existants ne changent pas.
            </p>
          </div>
          <CommitmentForm organizations={selectable} defaults={{
            organizationId: pro.default_organization_id ?? "",
            ngoShare: bpsToInput(pro.default_ngo_share_bps || 1000),
            contribution: pro.default_contribution_cents ? centsToInput(pro.default_contribution_cents) : "",
            causeMessage: pro.cause_message ?? "",
          }} />
        </Card>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Virements aux associations</h2>
        {ngoPayouts.length === 0 ? (
          <EmptyState title="Aucun virement pour l’instant"
            text="Après chaque vente, la part de l’association lui est virée automatiquement par Stripe. Chaque virement et sa preuve apparaîtront ici." />
        ) : (
          <Card className="p-0!">
            <ul className="divide-y divide-brand-50">
              {ngoPayouts.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm">
                  <div>
                    <p className="font-semibold">{p.organization?.name ?? "Association"}</p>
                    <p className="text-xs text-ink-500">{saleDate(p.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold tabular-nums">{formatCents(p.amount_cents)}</span>
                    <Badge tone={p.status === "paid" ? "success" : p.status === "failed" ? "danger" : p.status === "canceled" ? "neutral" : "brand"}>
                      {PAYOUT_STATUS_LABELS[p.status]}
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </section>
    </>
  );
}

export default function EngagementPage() {
  return (
    <main className="flex max-w-6xl flex-col gap-6">
      <Suspense fallback={<p className="text-ink-500">Chargement…</p>}><Engagement /></Suspense>
    </main>
  );
}
