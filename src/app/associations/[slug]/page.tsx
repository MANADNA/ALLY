import Link from "next/link";
import { causeIcon } from "@/lib/organizations/causes";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OrganizationBadges, TransparencyMeter } from "@/components/organizations/OrganizationBadges";
import { OrganizationAvatar } from "@/components/organizations/OrganizationCard";
import { formatDate } from "@/components/dashboard/ContributionTable";
import { PostCard } from "@/components/dashboard/PostCard";
import { Badge } from "@/components/ui/Badge";
import { Card, StatTile } from "@/components/ui/Card";
import { computeTotals } from "@/lib/contributions/aggregate";
import { listOrganizationContributions } from "@/lib/contributions/queries";
import { formatCents } from "@/lib/money/parse";
import { formatCount, impactByUnit } from "@/lib/organizations/content";
import { videoEmbedUrl } from "@/lib/organizations/media";
import { getOrganizationProfile, listPosts, listProjects } from "@/lib/organizations/posts";
import { getPublicOrganization, listCategories } from "@/lib/organizations/queries";

async function OrganizationDetails({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [org, categories] = await Promise.all([getPublicOrganization(slug), listCategories()]);
  if (!org) notFound();
  // Transparence : uniquement des totaux, jamais de donnée personnelle de donateur.
  const [profile, contributions, projects, posts] = await Promise.all([
    getOrganizationProfile(org.id), listOrganizationContributions(org.id),
    listProjects([org.id], { publicOnly: true }), listPosts([org.id], { publicOnly: true, limit: 12 }),
  ]);
  const totals = computeTotals(contributions);
  const video = videoEmbedUrl(profile?.video_url);
  const photos = profile?.photo_urls ?? [];
  const impact = impactByUnit(posts);
  const lastAt = contributions[0]?.createdAt;
  const names = org.categories
    .sort((a, b) => Number(b.is_primary) - Number(a.is_primary))
    .map((c) => categories.find((k) => k.id === c.category_id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  return (
    <>
      {profile?.cover_image_url && (
        // eslint-disable-next-line @next/next/no-img-element -- photo externe choisie par l’association
        <img src={profile.cover_image_url} alt="" className="h-48 w-full rounded-[var(--radius-card)] object-cover sm:h-64" />
      )}
      <Card className="flex flex-col gap-5 p-6 sm:flex-row sm:items-start">
        <OrganizationAvatar org={org} size={80} />
        <div className="flex flex-1 flex-col gap-3">
          <h1 className="text-3xl font-extrabold tracking-tight">{org.name}</h1>
          <div className="flex flex-wrap gap-2 text-sm">
            {names.map((c) => (
              <Link key={c.id} href={`/associations?cause=${c.slug}`}
                className="rounded-full bg-brand-50 px-3 py-1 font-semibold text-brand-700 hover:bg-brand-100">
                <span aria-hidden="true">{causeIcon(c.slug)}</span> {c.name}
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

      {video && (
        <div className="aspect-video overflow-hidden rounded-[var(--radius-card)] bg-ink-900">
          <iframe src={video} title={`Vidéo de présentation de ${org.name}`} className="h-full w-full" loading="lazy"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" />
        </div>
      )}

      {photos.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((u) => (
            <a key={u} href={u} target="_blank" rel="noopener noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element -- photo envoyée par l’association */}
              <img src={u} alt="" loading="lazy" className="aspect-square w-full rounded-2xl object-cover" />
            </a>
          ))}
        </div>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Transparence</h2>
        <div className="grid gap-4 sm:grid-cols-4">
          <StatTile value={formatCents(totals.ngoTotalCents)} label="Reçus via la plateforme" />
          <StatTile value={formatCount(totals.contributors)} label="Contributeurs" />
          <StatTile value={formatCount(totals.professionals)} label="Artistes et commerçants engagés" />
          <StatTile value={lastAt ? formatDate(lastAt) : "—"} label="Dernier don" />
        </div>
        {impact.length > 0 && (
          <Card className="flex flex-wrap gap-x-10 gap-y-3 bg-brand-50">
            {impact.map((i) => (
              <div key={i.unit}><p className="text-2xl font-extrabold text-brand-700">{formatCount(i.value)}</p><p className="text-sm text-ink-700">{i.unit}</p></div>
            ))}
          </Card>
        )}
      </section>

      {projects.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">Projets</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {projects.map((p) => (
              <Card key={p.id} className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <Badge tone={p.status === "completed" ? "success" : "brand"}>{p.status === "completed" ? "Terminé" : "En cours"}</Badge>
                  {p.goal_cents && <span className="text-xs font-semibold text-ink-500">Objectif {formatCents(p.goal_cents)}</span>}
                </div>
                <h3 className="font-bold">{p.title}</h3>
                {p.summary && <p className="line-clamp-4 whitespace-pre-line text-sm text-ink-700">{p.summary}</p>}
              </Card>
            ))}
          </div>
        </section>
      )}

      {posts.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">Actualités et résultats</h2>
          <div className="grid gap-4 sm:grid-cols-2">{posts.map((p) => <PostCard key={p.id} post={p} />)}</div>
        </section>
      )}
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
