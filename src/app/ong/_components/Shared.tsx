import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { OrganizationProfile } from "@/lib/organizations/posts";

export function NoOrganization() {
  return (
    <Card className="flex flex-col items-start gap-3">
      <p className="font-bold">Aucune association n’est rattachée à votre compte</p>
      <p className="text-sm text-ink-500">Faites la demande d’inscription de votre association : une fois validée, cet espace s’active.</p>
      <ButtonLink href="/associations/inscription">Inscrire mon association</ButtonLink>
    </Card>
  );
}

/** Rappels en haut de l’accueil : validation en cours, paiements à activer. */
export function StatusBanners({ org, paymentsReady }: { org: OrganizationProfile; paymentsReady: boolean }) {
  if (org.status !== "validated") {
    return (
      <Card className="border-warning-700/20 bg-warning-50">
        <p className="font-bold text-warning-700">Votre association est en cours de vérification</p>
        <p className="mt-1 text-sm text-ink-700">
          Vous pouvez déjà préparer votre fiche, vos projets et vos actualités. Ils seront visibles du public dès la validation.
        </p>
        {org.review_note && <p className="mt-2 text-sm text-ink-700"><b>Message de l’équipe :</b> {org.review_note}</p>}
      </Card>
    );
  }
  if (!paymentsReady) {
    return (
      <Card className="flex flex-col items-start gap-3 border-warning-700/20 bg-warning-50">
        <p className="font-bold text-warning-700">Activez la réception des dons</p>
        <p className="text-sm text-ink-700">Ouvrez votre compte Stripe (5 minutes) pour recevoir les virements des ventes solidaires.</p>
        <ButtonLink href="/ong/paiements">Activer les paiements</ButtonLink>
      </Card>
    );
  }
  return null;
}

export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex flex-col gap-1">
        {eyebrow && <p className="text-sm font-semibold text-brand-600">{eyebrow}</p>}
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export const Loading = () => <p className="text-ink-500">Chargement…</p>;
