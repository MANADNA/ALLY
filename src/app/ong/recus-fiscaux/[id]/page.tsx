import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PrintButton } from "@/components/PrintButton";
import { TaxReceiptDocument } from "@/components/tax/TaxReceiptDocument";
import { Card } from "@/components/ui/Card";
import { requireOrganizationMember } from "@/lib/organizations/membership";
import { listOrganizationReceipts } from "@/lib/tax-receipts/queries";
import { Loading, NoOrganization } from "../../_components/Shared";

/** Duplicata d'un reçu émis au nom de l'association. */
async function Receipt({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { org } = await requireOrganizationMember();
  if (!org) return <NoOrganization />;
  const r = (await listOrganizationReceipts(org.id)).find((x) => x.id === id);
  if (!r) notFound();
  return (
    <>
      <div className="flex items-center justify-between print:hidden">
        <Link href="/ong/recus-fiscaux" className="text-sm font-semibold text-brand-600">← Reçus émis</Link>
        <PrintButton label="Télécharger le duplicata (PDF)" />
      </div>
      <Card className="p-0! print:border-0 print:shadow-none"><TaxReceiptDocument r={r} /></Card>
    </>
  );
}

export default function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  return <main className="flex max-w-3xl flex-col gap-4"><Suspense fallback={<Loading />}><Receipt params={params} /></Suspense></main>;
}
