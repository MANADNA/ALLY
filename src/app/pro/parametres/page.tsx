import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/pro/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink, buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { getSessionUser } from "@/lib/auth/session";
import { requireProfessional } from "@/lib/encashments/queries";
import { ProfileForm } from "./ProfileForm";

const VERIFICATION: Record<string, { label: string; tone: "success" | "warning" | "neutral" | "danger" }> = {
  pending: { label: "Vérification à venir", tone: "neutral" },
  in_review: { label: "En cours de vérification", tone: "warning" },
  verified: { label: "Vérifié", tone: "success" },
  rejected: { label: "Refusé", tone: "danger" },
  suspended: { label: "Suspendu", tone: "danger" },
};

async function Settings() {
  const { pro } = await requireProfessional();
  const user = await getSessionUser();
  const ready = pro.stripe_details_submitted && pro.stripe_transfers_active;
  const v = VERIFICATION[pro.verification_status] ?? VERIFICATION.pending;
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Card className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-bold">Profil</h2>
          <Badge tone={v.tone}>{v.label}</Badge>
        </div>
        <p className="text-sm text-ink-500">{pro.kind === "artist" ? "Artiste / créateur" : "Commerçant"}</p>
        <ProfileForm defaults={{ publicName: pro.public_name, legalName: pro.legal_name ?? "", siret: pro.siret ?? "",
          shopAddressLine1: pro.shop_address_line1 ?? "", shopPostalCode: pro.shop_postal_code ?? "", shopCity: pro.shop_city ?? "" }} />
      </Card>
      <div className="flex flex-col gap-4">
        <Card className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-bold">Paiements</h2>
            <Badge tone={ready ? "success" : "warning"}>{ready ? "Actifs" : "À activer"}</Badge>
          </div>
          <p className="text-sm text-ink-500">Compte Stripe qui reçoit l’argent de vos ventes, coordonnées bancaires et virements.</p>
          <ButtonLink href="/pro/paiements" variant={ready ? "secondary" : "primary"}>{ready ? "Gérer mon compte Stripe" : "Activer les paiements"}</ButtonLink>
        </Card>
        <Card className="flex flex-col gap-3">
          <h2 className="font-bold">Engagement</h2>
          <p className="text-sm text-ink-500">Association, part reversée et cause proposées par défaut.</p>
          <Link href="/pro/engagement" className={buttonClass("secondary")}>Régler mon engagement</Link>
          <Link href="/pro/impact" className={buttonClass("ghost")}>Voir mon impact</Link>
        </Card>
        <Card className="flex flex-col gap-3">
          <h2 className="font-bold">Compte</h2>
          <p className="break-all text-sm text-ink-500">{user?.email}</p>
          <Link href="/compte" className={buttonClass("ghost")}>Email et mot de passe</Link>
        </Card>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <main className="flex max-w-6xl flex-col gap-6">
      <PageHeader title="Paramètres" />
      <Suspense fallback={<p className="text-ink-500">Chargement…</p>}><Settings /></Suspense>
    </main>
  );
}
