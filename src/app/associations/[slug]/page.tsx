import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OrganizationBadges, TransparencyMeter } from "@/components/organizations/OrganizationBadges";
import { OrganizationAvatar } from "@/components/organizations/OrganizationCard";
import { Card, StatTile } from "@/components/ui/Card";
import { getPublicOrganization, listCategories } from "@/lib/organizations/queries";

async function OrganizationDetails({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [org, categories] = await Promise.all([getPublicOrganization(slug), listCategories()]);
  if (!org) notFound();
  const names = org.categories
    .sort((a, b) => Number(b.is_primary) - Number(a.is_primary))
    .map((c) => categories.find((k) => k.id === c.category_id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  return (
    <>
      <Card className="flex flex-col gap-5 p-6 sm:flex-row sm:items-start">
        <OrganizationAvatar org={org} size={80} />
        <div className="flex flex-1 flex-col gap-3">
          <h1 className="text-3xl font-extrabold tracking-tight">{org.name}</h1>
          <div className="flex flex-wrap gap-2 text-sm">
            {names.map((c) => (
              <Link key={c.id} href={`/associations?rubrique=${c.slug}`}
                className="rounded-full bg-brand-50 px-3 py-1 font-semibold text-brand-700 hover:bg-brand-100">
                {c.name}
              </Link>
            ))}
          </div>
          <OrganizationBadges org={org} />
          <TransparencyMeter score={org.transparency_score} />
          {org.website && (
            <a href={org.website} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-brand-600 underline">
              Site de l’association
            </a>
          )}
        </div>
      </Card>

      {org.description && (
        <Card>
          <h2 className="mb-2 text-lg font-bold">À propos</h2>
          <p className="whitespace-pre-line text-ink-700">{org.description}</p>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {/* Les totaux viendront du fil public de transparence (étape 6). */}
        <StatTile value="0 €" label="Reçus via la plateforme" />
        <StatTile value="—" label="Dernier don publié" />
      </div>
    </>
  );
}

export default function OrganizationPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-10">
      <Link href="/associations" className="text-sm font-semibold text-brand-600">← Toutes les associations</Link>
      <Suspense fallback={<p className="text-ink-500">Chargement…</p>}>
        <OrganizationDetails params={params} />
      </Suspense>
    </main>
  );
}
