import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { Card } from "@/components/ui/Card";
import { formatCents } from "@/lib/money/parse";
import { requireOrganizationMember } from "@/lib/organizations/membership";
import { listOrganizationReceipts } from "@/lib/tax-receipts/queries";
import { Loading, NoOrganization, PageHeader } from "../_components/Shared";

const day = (iso: string) => new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" });

/** Registre des reçus émis au nom de l'association (à conserver, utile pour la déclaration annuelle). */
async function Receipts() {
  const { org } = await requireOrganizationMember();
  if (!org) return <NoOrganization />;
  const receipts = await listOrganizationReceipts(org.id);
  return (
    <>
      <Link href="/ong/documents" className="text-sm font-semibold text-brand-600">← Mes documents</Link>
      <PageHeader eyebrow="Documents" title="Reçus fiscaux émis" />
      {receipts.length === 0 ? (
        <EmptyState title="Aucun reçu émis pour l’instant">Les reçus apparaîtront ici dès qu’un donateur en demandera un.</EmptyState>
      ) : (
        <Card className="overflow-x-auto p-0!">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-brand-100 text-left text-ink-500">
              <th className="px-4 py-2 font-medium">N°</th><th className="px-4 py-2 font-medium">Date du don</th>
              <th className="px-4 py-2 font-medium">Donateur</th><th className="px-4 py-2 text-right font-medium">Montant</th><th className="px-4 py-2" />
            </tr></thead>
            <tbody>
              {receipts.map((r) => (
                <tr key={r.id} className="border-b border-brand-50">
                  <td className="px-4 py-2 font-semibold">{r.receipt_number}</td>
                  <td className="px-4 py-2">{day(r.donation_date)}</td>
                  <td className="px-4 py-2">{r.donor_name}{r.cancelled_at && <span className="ml-2 text-xs font-semibold text-danger-700">annulé</span>}</td>
                  <td className="px-4 py-2 text-right font-semibold">{formatCents(r.amount_cents)}</td>
                  <td className="px-4 py-2 text-right"><Link href={`/ong/recus-fiscaux/${r.id}`} className="text-xs font-semibold text-brand-600 underline">Voir</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      <p className="text-xs text-ink-500">Ces informations sont réservées à l’émission des reçus et à votre déclaration annuelle des dons.</p>
    </>
  );
}

export default function ReceiptsPage() {
  return <main className="flex max-w-5xl flex-col gap-4"><Suspense fallback={<Loading />}><Receipts /></Suspense></main>;
}
