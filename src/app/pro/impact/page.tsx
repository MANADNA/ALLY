import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, PageHeader } from "@/components/pro/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { requireProfessional } from "@/lib/encashments/queries";
import { formatCents } from "@/lib/money/parse";
import { listMySales, listOrganizationsByIds } from "@/lib/pro-dashboard/queries";
import { summarize, totalsByOrganization } from "@/lib/pro-dashboard/sales";

async function Impact() {
  const { pro } = await requireProfessional();
  const sales = await listMySales(pro.id);
  const s = summarize(sales);
  const totals = totalsByOrganization(sales);
  const orgs = await listOrganizationsByIds(totals.map((t) => t.organizationId));
  const share = s.revenueCents > 0 ? Math.round((s.ngoTotalCents * 100) / s.revenueCents) : 0;

  return (
    <>
      <PageHeader title="Impact" intro="Le bien que font vos ventes, à montrer fièrement à vos clients." />

      <section className="relative overflow-hidden rounded-[var(--radius-card)] bg-brand-600 px-6 py-10 text-white sm:px-10">
        <span className="pointer-events-none absolute -top-10 -right-6 text-[11rem] leading-none text-white/10" aria-hidden="true">♥</span>
        <p className="text-sm font-semibold text-white/80">Grâce à vous et à vos clients</p>
        <p className="mt-2 text-5xl font-extrabold tracking-tight tabular-nums sm:text-6xl">{formatCents(s.ngoTotalCents)}</p>
        <p className="mt-2 text-lg font-semibold">reversés à {s.associations} association{s.associations > 1 ? "s" : ""}</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-white/10 p-4">
            <p className="text-2xl font-extrabold tabular-nums">{s.count}</p>
            <p className="text-sm text-white/80">vente{s.count > 1 ? "s" : ""} solidaire{s.count > 1 ? "s" : ""}</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-4">
            <p className="text-2xl font-extrabold tabular-nums">{formatCents(s.freeDonationCents)}</p>
            <p className="text-sm text-white/80">donnés en plus par vos clients</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-4">
            <p className="text-2xl font-extrabold tabular-nums">{share} %</p>
            <p className="text-sm text-white/80">de votre chiffre d’affaires transformé en soutien</p>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Les causes que vous soutenez</h2>
        {totals.length === 0 ? (
          <EmptyState title="Votre impact commence à la première vente" text="Choisissez une association, créez un lien de paiement, et suivez ici tout ce que vous lui reversez.">
            <ButtonLink href="/pro/liens/nouveau">Créer un lien</ButtonLink>
          </EmptyState>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {totals.map((t) => {
              const org = orgs.get(t.organizationId);
              return (
                <Card key={t.organizationId} className="flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-brand-50 text-lg font-extrabold text-brand-600">
                      {org?.logo_url
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={org.logo_url} alt="" className="size-full object-cover" />
                        : t.organizationName.replace(/^\[EXEMPLE\]\s*/, "").charAt(0)}
                    </span>
                    <p className="font-bold leading-tight">{t.organizationName}</p>
                  </div>
                  {org?.description && <p className="line-clamp-3 text-sm text-ink-500">{org.description}</p>}
                  <p className="mt-auto text-2xl font-extrabold text-brand-700 tabular-nums">{formatCents(t.ngoTotalCents)}</p>
                  <p className="-mt-2 text-xs text-ink-500">{t.sales} vente{t.sales > 1 ? "s" : ""}</p>
                  {org && <Link href={`/associations/${org.slug}`} className="text-sm font-semibold text-brand-600 hover:text-brand-700">Voir sa page de transparence →</Link>}
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <Card className="flex flex-col gap-2 bg-surface">
        <p className="font-bold">Bientôt</p>
        <p className="text-sm text-ink-500">
          Les actualités et résultats publiés par vos associations, et un fil public de vos ventes solidaires (anonymisé) à partager avec vos clients.
        </p>
      </Card>
    </>
  );
}

export default function ImpactPage() {
  return (
    <main className="flex max-w-6xl flex-col gap-6">
      <Suspense fallback={<p className="text-ink-500">Chargement…</p>}><Impact /></Suspense>
    </main>
  );
}
