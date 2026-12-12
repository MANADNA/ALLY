import { Suspense } from "react";
import { PaymentPage } from "@/components/payment/PaymentPage";
import { getPublicPaymentByRequest } from "@/lib/encashments/queries";

async function Content({ params }: { params: Promise<{ publicId: string }> }) {
  const { publicId } = await params;
  return <PaymentPage payment={await getPublicPaymentByRequest(publicId)} source="magasin" publicId={publicId} />;
}

/** Paiement d’un montant saisi en magasin (QR affiché sur l’écran du commerçant). */
export default function PayRequestPage({ params }: { params: Promise<{ publicId: string }> }) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 bg-surface px-4 py-8">
      <Suspense fallback={<p className="text-center text-ink-500">Chargement…</p>}><Content params={params} /></Suspense>
    </main>
  );
}
