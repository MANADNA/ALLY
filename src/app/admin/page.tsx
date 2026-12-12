import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { StatTile } from "@/components/ui/Card";
import { listOrganizationsForReview } from "@/lib/organizations/queries";

async function Overview() {
  const orgs = await listOrganizationsForReview();
  const count = (s: string) => orgs.filter((o) => o.status === s).length;
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <StatTile value={String(count("submitted"))} label="Demandes à traiter" />
      <StatTile value={String(count("in_review"))} label="En vérification" />
      <StatTile value={String(count("validated"))} label="ONG validées" />
    </div>
  );
}

export default function AdminHome() {
  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-extrabold">Administration</h1>
      <Suspense fallback={<p className="text-ink-500">Chargement…</p>}><Overview /></Suspense>
      <ButtonLink href="/admin/ong" className="self-start">Ouvrir la file de validation</ButtonLink>
      <p className="text-sm text-ink-500">
        Transactions, litiges, reversements et journal d’audit complet arrivent à l’étape 9.
      </p>
    </main>
  );
}
