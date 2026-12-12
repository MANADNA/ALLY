import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Card, StatTile } from "@/components/ui/Card";
import { listMyEncashments, requireProfessional } from "@/lib/encashments/queries";

async function Home() {
  const { pro } = await requireProfessional();
  const encashments = await listMyEncashments(pro.id);
  const active = encashments.filter((e) => e.status === "active").length;
  return (
    <>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold text-brand-600">{pro.kind === "artist" ? "Artiste / créateur" : "Commerçant"}</p>
        <h1 className="text-2xl font-extrabold">Bonjour {pro.public_name}</h1>
      </div>
      {!(pro.stripe_details_submitted && pro.stripe_transfers_active) && (
        <Card className="flex flex-col items-start gap-3 border-warning-700/20 bg-warning-50">
          <p className="font-bold text-warning-700">Activez les paiements pour encaisser</p>
          <p className="text-sm text-ink-700">Vos clients voient vos liens, mais ne peuvent pas payer tant que votre compte Stripe n’est pas ouvert (5 minutes).</p>
          <ButtonLink href="/pro/paiements">Activer les paiements</ButtonLink>
        </Card>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile value="0" label="Ventes" />
        <StatTile value="0 €" label="Reversés aux associations" />
        <StatTile value={String(active)} label="Liens de paiement actifs" />
      </div>
      <Card className="flex flex-col items-start gap-3">
        <p className="font-bold">Créez un lien de paiement en 10 secondes</p>
        <p className="text-sm text-ink-500">Une œuvre, une prestation ou un montant saisi en magasin, et l’association que vous soutenez.</p>
        <ButtonLink href="/pro/liens/nouveau">Créer un lien</ButtonLink>
      </Card>
      <p className="text-xs text-ink-500">Les ventes, reversements et l’impact s’afficheront ici au fil des étapes 5 à 7.</p>
    </>
  );
}

export default function ProHome() {
  return (
    <main className="flex max-w-4xl flex-col gap-6">
      <Suspense fallback={<p className="text-ink-500">Chargement…</p>}><Home /></Suspense>
    </main>
  );
}
