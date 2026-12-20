import Link from "next/link";
import { Suspense } from "react";
import { Kpi } from "@/components/pro/Kpi";
import { EmptyState, PageHeader } from "@/components/pro/PageHeader";
import { RevenueChart } from "@/components/pro/RevenueChart";
import { SalesTable } from "@/components/pro/SalesTable";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { listMyEncashments, requireProfessional } from "@/lib/encashments/queries";
import { formatCents } from "@/lib/money/parse";
import { listMySales } from "@/lib/pro-dashboard/queries";
import { dailySeries, summarize } from "@/lib/pro-dashboard/sales";

async function Home() {
  const { pro } = await requireProfessional();
  const [encashments, sales] = await Promise.all([listMyEncashments(pro.id), listMySales(pro.id)]);
  const active = encashments.filter((e) => e.status === "active").length;
  const total = summarize(sales);
  const series = dailySeries(sales, 30);
  const last30 = series.reduce((n, p) => n + p.revenueCents, 0);
  const paymentsReady = pro.stripe_details_submitted && pro.stripe_transfers_active;

  return (
    <>
      <PageHeader eyebrow={pro.kind === "artist" ? "Artiste / créateur" : "Commerçant"} title={`Bonjour ${pro.public_name}`}
        intro="Vos ventes solidaires en un coup d’œil.">
        <ButtonLink href="/pro/liens/nouveau">+ Créer un lien</ButtonLink>
      </PageHeader>

      {!paymentsReady && (
        <Card className="flex flex-col items-start gap-3 border-warning-700/20 bg-warning-50 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-bold text-warning-700">Activez les paiements pour encaisser</p>
            <p className="text-sm text-ink-700">Vos clients voient vos liens, mais ne peuvent pas payer tant que votre compte Stripe n’est pas ouvert (5 minutes).</p>
          </div>
          <ButtonLink href="/pro/paiements">Activer les paiements</ButtonLink>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi icon="heart" highlight value={formatCents(total.ngoTotalCents)} label="Reversés aux associations"
          hint={total.associations > 0 ? `${total.associations} association${total.associations > 1 ? "s" : ""} soutenue${total.associations > 1 ? "s" : ""}` : "Grâce à vos ventes"} />
        <Kpi icon="chart" value={formatCents(total.revenueCents)} label="Chiffre d’affaires total" hint={`${formatCents(last30)} sur 30 jours`} />
        <Kpi icon="card" value={String(total.count)} label={total.count > 1 ? "Ventes" : "Vente"} hint={`Revenu net : ${formatCents(total.professionalNetCents)}`} />
        <Kpi icon="link" value={String(active)} label={active > 1 ? "Liens actifs" : "Lien actif"} hint={`${encashments.length} au total`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="flex flex-col gap-3 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">Chiffre d’affaires, 30 derniers jours</h2>
            <Link href="/pro/ventes" className="text-sm font-semibold text-brand-600 hover:text-brand-700">Voir les ventes →</Link>
          </div>
          <RevenueChart points={series} />
        </Card>
        <Card className="flex flex-col gap-3 bg-gradient-to-br from-brand-50 to-white">
          <h2 className="font-bold">Raccourcis</h2>
          <Link href="/pro/liens/nouveau" className="rounded-xl bg-white px-4 py-3 text-sm font-semibold shadow-sm ring-1 ring-brand-100 hover:ring-brand-300">
            ⚡ Créer un lien en 10 secondes
          </Link>
          <Link href="/pro/engagement" className="rounded-xl bg-white px-4 py-3 text-sm font-semibold shadow-sm ring-1 ring-brand-100 hover:ring-brand-300">
            ♥ Voir mes reversements
          </Link>
          {/* Téléchargement d'un fichier (route.ts), pas une page : <a> voulu. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/pro/ventes/export" className="rounded-xl bg-white px-4 py-3 text-sm font-semibold shadow-sm ring-1 ring-brand-100 hover:ring-brand-300">
            ⬇ Télécharger mes ventes (CSV)
          </a>
          <Link href="/pro/liens" className="rounded-xl bg-white px-4 py-3 text-sm font-semibold shadow-sm ring-1 ring-brand-100 hover:ring-brand-300">
            ⟨/⟩ Bouton pour mon site
          </Link>
        </Card>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Dernières ventes</h2>
        {sales.length === 0 ? (
          <EmptyState title="Pas encore de vente" text="Partagez votre lien ou votre QR code : chaque vente apparaîtra ici, avec la part reversée à l’association.">
            <ButtonLink href={encashments.length ? "/pro/liens" : "/pro/liens/nouveau"}>
              {encashments.length ? "Partager un lien" : "Créer mon premier lien"}
            </ButtonLink>
          </EmptyState>
        ) : (
          <SalesTable sales={sales.slice(0, 5)} />
        )}
      </section>
    </>
  );
}

export default function ProHome() {
  return (
    <main className="flex max-w-6xl flex-col gap-6">
      <Suspense fallback={<p className="text-ink-500">Chargement…</p>}><Home /></Suspense>
    </main>
  );
}
