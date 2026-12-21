import Link from "next/link";
import { Suspense } from "react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { requireOrganizationMember } from "@/lib/organizations/membership";
import { getMyOrganization } from "@/lib/organizations/queries";
import { STATUS_LABELS } from "@/lib/organizations/status";
import { ProfileForm } from "../_components/Forms";
import { Loading, NoOrganization, PageHeader } from "../_components/Shared";

async function Settings() {
  const { user, org } = await requireOrganizationMember();
  if (!org) return <NoOrganization />;
  const stripe = await getMyOrganization(user.id);
  const paymentsReady = Boolean(stripe?.stripe_details_submitted && stripe.stripe_transfers_active);
  return (
    <>
      <PageHeader title="Paramètres" />
      <div className="grid gap-4 md:grid-cols-3">
        <SettingLink href="/ong/paiements" title="Paiements" text={paymentsReady ? "Compte Stripe actif" : "À activer pour recevoir les virements"}
          badge={<Badge tone={paymentsReady ? "success" : "warning"}>{paymentsReady ? "Actif" : "À faire"}</Badge>} />
        <SettingLink href={org.status === "validated" ? `/associations/${org.slug}` : "/ong/parametres"} title="Fiche publique et transparence"
          text={org.status === "validated" ? "Ce que voient les clients et donateurs" : "Visible après validation"}
          badge={<Badge tone={org.status === "validated" ? "success" : "warning"}>{STATUS_LABELS[org.status]}</Badge>} />
        <SettingLink href="/ong/export" title="Export des dons" text="Fichier CSV pour votre comptabilité" download />
      </div>
      <Card>
        <h2 className="text-lg font-bold">Fiche publique</h2>
        <p className="mb-5 mt-1 text-sm text-ink-500">
          Le nom, les numéros officiels et l’habilitation aux reçus fiscaux sont vérifiés par notre équipe : écrivez-nous pour les modifier.
        </p>
        <ProfileForm initial={{
          description: org.description ?? "", website: org.website ?? "", logoUrl: org.logo_url ?? "",
          coverImageUrl: org.cover_image_url ?? "", contactEmail: org.contact_email ?? "",
          videoUrl: org.video_url ?? "", photoUrls: org.photo_urls,
        }} />
      </Card>
    </>
  );
}

function SettingLink({ href, title, text, badge, download }: { href: string; title: string; text: string; badge?: React.ReactNode; download?: boolean }) {
  const body = (
    <Card className="flex h-full flex-col gap-2 transition hover:border-brand-300">
      <div className="flex items-center justify-between gap-2"><p className="font-bold">{title}</p>{badge}</div>
      <p className="text-sm text-ink-500">{text}</p>
    </Card>
  );
  return download ? <a href={href} download>{body}</a> : <Link href={href}>{body}</Link>;
}

export default function SettingsPage() {
  return <main className="flex max-w-5xl flex-col gap-6"><Suspense fallback={<Loading />}><Settings /></Suspense></main>;
}
