import Link from "next/link";
import { Suspense } from "react";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { requireOrganizationMember } from "@/lib/organizations/membership";
import { STATUS_LABELS } from "@/lib/organizations/status";
import { ProfileForm } from "../_components/Forms";
import { Loading, NoOrganization, PageHeader } from "../_components/Shared";

/** « Ma fiche » : ce que voient les clients (logo, présentation, vidéo, photos). */
async function Settings() {
  const { org } = await requireOrganizationMember();
  if (!org) return <NoOrganization />;
  const validated = org.status === "validated";
  return (
    <>
      <PageHeader title="Ma fiche">
        {validated && <ButtonLink href={`/associations/${org.slug}`} variant="secondary">Voir ma fiche publique</ButtonLink>}
      </PageHeader>
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Ce que voient les clients</h2>
          <Badge tone={validated ? "success" : "warning"}>{STATUS_LABELS[org.status]}</Badge>
        </div>
        <p className="mb-5 mt-1 text-sm text-ink-500">
          Le nom et les numéros officiels sont vérifiés par notre équipe : écrivez-nous pour les modifier.
        </p>
        <ProfileForm initial={{
          description: org.description ?? "", website: org.website ?? "", logoUrl: org.logo_url ?? "",
          coverImageUrl: org.cover_image_url ?? "", contactEmail: org.contact_email ?? "",
          videoUrl: org.video_url ?? "", photoUrls: org.photo_urls,
        }} />
      </Card>
      {/* Outils facultatifs, repliés pour ne pas encombrer. */}
      <details className="rounded-[var(--radius-card)] border border-brand-100 bg-white px-5 py-4 text-sm">
        <summary className="cursor-pointer font-semibold text-ink-700">Plus d’options (facultatif)</summary>
        <ul className="mt-3 flex flex-col gap-2 text-brand-600">
          <li><Link href="/ong/projets" className="font-semibold hover:underline">Projets et actualités</Link> <span className="text-ink-500">: donner des nouvelles aux donateurs</span></li>
          <li><Link href="/ong/impact" className="font-semibold hover:underline">Résultats</Link> <span className="text-ink-500">: partager ce que les dons ont permis</span></li>
          <li><Link href="/ong/preuves" className="font-semibold hover:underline">Preuves de reversement</Link> <span className="text-ink-500">: justificatifs des virements reçus</span></li>
        </ul>
      </details>
    </>
  );
}

export default function SettingsPage() {
  return <main className="flex max-w-3xl flex-col gap-6"><Suspense fallback={<Loading />}><Settings /></Suspense></main>;
}
