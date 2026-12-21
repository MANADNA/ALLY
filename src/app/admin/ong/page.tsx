import Link from "next/link";
import { Suspense } from "react";
import { OrganizationBadges } from "@/components/organizations/OrganizationBadges";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { listOrganizationsForReview } from "@/lib/organizations/queries";
import { listPendingTaxRequests } from "@/lib/tax-receipts/queries";
import { ORGANIZATION_STATUSES, STATUS_LABELS, type OrganizationStatus } from "@/lib/organizations/status";

const TONES: Record<OrganizationStatus, "warning" | "brand" | "success" | "danger" | "neutral"> = {
  submitted: "warning", in_review: "brand", validated: "success", suspended: "danger", removed: "neutral",
};

async function Queue() {
  const [orgs, taxRequests] = await Promise.all([listOrganizationsForReview(), listPendingTaxRequests()]);
  return (
    <div className="flex flex-col gap-8">
      {taxRequests.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="flex items-center gap-2 text-lg font-bold">Reçus fiscaux à vérifier <Badge tone="warning">{taxRequests.length}</Badge></h2>
          <ul className="flex flex-col gap-2">
            {taxRequests.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/ong/${o.id}`}>
                  <Card className="p-4 hover:border-brand-300">
                    <p className="font-bold">{o.name}</p>
                    <p className="text-xs text-ink-500">Mandat donné le {new Date(o.tax_receipt_mandate_at).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })}</p>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {ORGANIZATION_STATUSES.map((status) => {
        const list = orgs.filter((o) => o.status === status);
        return (
          <section key={status} className="flex flex-col gap-3">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              {STATUS_LABELS[status]} <Badge tone={TONES[status]}>{list.length}</Badge>
            </h2>
            {list.length === 0 ? (
              <p className="text-sm text-ink-500">Aucune.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {list.map((o) => (
                  <li key={o.id}>
                    <Link href={`/admin/ong/${o.id}`}>
                      <Card className="flex flex-col gap-2 p-4 hover:border-brand-300 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="font-bold">{o.name}</p>
                          <p className="text-xs text-ink-500">
                            Demande du {new Date(o.created_at).toLocaleDateString("fr-FR")}
                            {o.claims_tax_receipts && " · se déclare habilitée aux reçus fiscaux"}
                          </p>
                        </div>
                        <OrganizationBadges org={o} />
                      </Card>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

export default function AdminOrganizationsPage() {
  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-extrabold">Validation des ONG</h1>
      <Suspense fallback={<p className="text-ink-500">Chargement…</p>}><Queue /></Suspense>
    </main>
  );
}
