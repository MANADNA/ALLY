import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Card } from "@/components/ui/Card";
import { getMyPaymentRequest, requireProfessional } from "@/lib/encashments/queries";
import { getBaseUrl } from "@/lib/http/base-url";
import { formatCents } from "@/lib/money/parse";
import { qrSvg } from "@/lib/qr";

async function Terminal({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { pro } = await requireProfessional();
  const req = await getMyPaymentRequest(pro.id, id);
  if (!req) notFound();
  const url = `${await getBaseUrl()}/payer/r/${req.public_id}`;
  return (
    <Card className="flex flex-col items-center gap-4 p-8 text-center">
      <p className="text-sm font-semibold text-ink-500">{req.encashment.title}</p>
      <p className="text-5xl font-extrabold">{formatCents(req.amount_cents)}</p>
      {req.expired || req.status !== "open" ? (
        <p className="rounded-xl bg-warning-50 px-4 py-3 text-warning-700">Ce QR code n’est plus valable. Saisissez à nouveau le montant.</p>
      ) : (
        <>
          <div className="rounded-3xl border-4 border-brand-100 p-3" dangerouslySetInnerHTML={{ __html: await qrSvg(url, 280) }} />
          <p className="font-semibold">Faites scanner ce QR code à votre client</p>
          <p className="text-xs text-ink-500">Valable 30 minutes · {url}</p>
        </>
      )}
    </Card>
  );
}

export default function TerminalPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4">
      <Link href="/pro/liens" className="text-sm font-semibold text-brand-600">← Liens de paiement</Link>
      <Suspense fallback={<p className="text-ink-500">Chargement…</p>}><Terminal params={params} /></Suspense>
    </main>
  );
}
