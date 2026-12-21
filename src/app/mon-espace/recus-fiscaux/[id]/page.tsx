import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PrintButton } from "@/components/PrintButton";
import { TaxReceiptDocument } from "@/components/tax/TaxReceiptDocument";
import { Card } from "@/components/ui/Card";
import { formatCents } from "@/lib/money/parse";
import { getIssuingStates, lastDonorIdentity, listReceiptsForTransactions } from "@/lib/tax-receipts/queries";
import { receiptAvailability } from "@/lib/tax-receipts/rules";
import { loadMySpace } from "../../_components/data";
import { Loading } from "../../_components/Ui";
import { DonorForm } from "../DonorForm";

/** Reçu fiscal du don libre d'un paiement : à télécharger s'il existe, sinon à demander (nom et adresse). */
async function TaxReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, contributions } = await loadMySpace();
  const c = contributions.find((x) => x.id === id);
  if (!c) notFound();
  const back = <Link href="/mon-espace/contributions" className="text-sm font-semibold text-brand-600">← Mes achats et justificatifs</Link>;

  const receipt = c.source === "transaction" ? (await listReceiptsForTransactions([c.id])).get(c.id) : undefined;
  if (receipt) {
    return (
      <>
        <div className="flex items-center justify-between print:hidden">{back}<PrintButton label="Télécharger mon reçu (PDF)" /></div>
        <Card className="p-0! print:border-0 print:shadow-none"><TaxReceiptDocument r={receipt} /></Card>
        <p className="text-xs text-ink-500 print:hidden">Conservez ce reçu : il justifie la réduction d’impôt sur votre déclaration de revenus.</p>
      </>
    );
  }

  const availability = receiptAvailability(c, (await getIssuingStates([c.organizationId])).get(c.organizationId) ?? null);
  const last = availability === "available" ? await lastDonorIdentity(user.id) : null;
  return (
    <>
      {back}
      <Card className="flex flex-col gap-4">
        <h1 className="text-xl font-extrabold">Reçu fiscal</h1>
        {availability === "available" && (
          <>
            <p className="text-sm text-ink-700">
              Votre don libre de <b>{formatCents(c.freeDonationCents)}</b> à {c.organizationName} ouvre droit à un reçu fiscal.
              Indiquez vos nom et adresse : ils sont obligatoires sur le reçu.
            </p>
            <DonorForm transactionId={c.id} organizationName={c.organizationName} initial={{
              donorName: last?.donor_name ?? "", addressLine1: last?.donor_address_line1 ?? "",
              postalCode: last?.donor_postal_code ?? "", city: last?.donor_city ?? "", country: last?.donor_country ?? "France",
            }} />
          </>
        )}
        {availability === "after_confirmation" && (
          <p className="text-sm text-ink-700">Votre paiement est en cours de confirmation. Revenez dans quelques minutes pour obtenir votre reçu.</p>
        )}
        {availability === "ask_association" && (
          <p className="text-sm text-ink-700">
            {c.organizationName} est habilitée à délivrer des reçus fiscaux mais ne les émet pas encore par la plateforme.
            Demandez-le-lui en indiquant la référence <b>{c.id}</b>.
          </p>
        )}
        {availability === "none" && (
          <p className="text-sm text-ink-700">
            Ce paiement n’ouvre pas droit à un reçu fiscal. Seul un <b>don libre</b> à une association habilitée en donne un ;
            la part du prix reversée par le vendeur n’est pas un don de votre part.
          </p>
        )}
      </Card>
    </>
  );
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return <main className="flex max-w-3xl flex-col gap-4"><Suspense fallback={<Loading />}><TaxReceiptPage params={params} /></Suspense></main>;
}
