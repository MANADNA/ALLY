import Link from "next/link";
import { after, connection } from "next/server";
import { recordPaidCheckoutSession } from "@/lib/payments/processing";
import { createPaymentStore } from "@/lib/payments/store";
import { createStripeGateway } from "@/lib/payments/stripe-gateway";
import { Suspense } from "react";
import { BracketLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { formatCents } from "@/lib/money/parse";
import { getStripe } from "@/lib/stripe/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

async function Receipt({ searchParams }: { searchParams: Promise<{ session?: string }> }) {
  await connection();
  const { session: sessionId } = await searchParams;
  const stripe = getStripe();
  if (!stripe || !sessionId || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return <Missing />;
  const session = await stripe.checkout.sessions.retrieve(sessionId).catch(() => null);
  if (!session) return <Missing />;
  const db = createSupabaseAdminClient();
  const { data: row } = await db.from("checkout_sessions")
    .select("id, status, payment_request_id, price_cents, free_donation_cents, platform_tip_cents, gross_cents, ngo_total_cents, organization:organizations(name, tax_receipt_status), professional:professional_profiles(public_name)")
    .eq("stripe_checkout_session_id", session.id).maybeSingle();
  if (!row) return <Missing />;
  const paid = session.payment_status === "paid";
  // Affichage immédiat. La transaction définitive est créée par le webhook signé de Stripe (étape 5) ;
  // en filet de sécurité, on l'enregistre aussi ici, après la réponse, à partir de la session relue chez Stripe.
  if (paid) {
    after(async () => {
      await recordPaidCheckoutSession(session, { store: createPaymentStore(), stripe: createStripeGateway(stripe) })
        .catch((e) => console.error("[merci] enregistrement du paiement", e instanceof Error ? e.message : e));
    });
  }
  if (paid && row.status === "open") {
    const pi = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
    await db.from("checkout_sessions").update({ status: "completed", completed_at: new Date().toISOString(), stripe_payment_intent_id: pi ?? null })
      .eq("id", row.id).eq("status", "open");
    if (row.payment_request_id) await db.from("payment_requests").update({ status: "paid" }).eq("id", row.payment_request_id).eq("status", "open");
  }
  const r = row as unknown as { organization: { name: string; tax_receipt_status: string } | null; professional: { public_name: string } | null; gross_cents: number; ngo_total_cents: number; free_donation_cents: number; platform_tip_cents: number };
  return (
    <Card className="flex flex-col items-center gap-4 border-ink-900 bg-citron p-8 text-center">
      <span className="label-mono self-start">[ {paid ? "Paiement réussi" : "Confirmation en cours"} ]</span>
      {paid
        ? <svg viewBox="0 0 24 24" aria-hidden="true" className="h-24 w-24"><path className="beat fill-ink-900" d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
        : <div aria-hidden="true" className="text-4xl">…</div>}
      <h1 className="accent-serif text-6xl leading-none">{paid ? "merci." : "un instant…"}</h1>
      <p className="text-lg text-ink-900">
        Vous avez payé <b>{formatCents(r.gross_cents)}</b> à {r.professional?.public_name}. Grâce à vous, l’association reçoit
      </p>
      <p className="num-display text-7xl">+ {formatCents(r.ngo_total_cents)}</p>
      <p className="font-semibold">{r.organization?.name}</p>
      {paid && r.free_donation_cents > 0 && r.organization?.tax_receipt_status === "eligible" && (
        <p className="text-sm text-ink-700">
          Votre don libre de {formatCents(r.free_donation_cents)} peut vous donner droit à un <b>reçu fiscal</b>.{" "}
          <Link href="/mon-espace/contributions" className="font-semibold text-brand-600 underline">Obtenez-le dans votre espace</Link>
          {" "}(connectez-vous avec l’adresse e-mail utilisée pour payer).
        </p>
      )}
      {r.platform_tip_cents > 0 && <p className="text-sm text-ink-700">Et merci pour votre contribution de {formatCents(r.platform_tip_cents)} à la plateforme.</p>}
      <p className="text-sm text-ink-700">Paiement de test : aucun argent réel n’a été débité.</p>
      <BracketLink href="/associations" className="mt-2">Découvrir d’autres associations</BracketLink>
    </Card>
  );
}

function Missing() {
  return <Card className="p-8 text-center"><p className="text-ink-700">Paiement introuvable.</p></Card>;
}

export default function ThanksPage({ searchParams }: { searchParams: Promise<{ session?: string }> }) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-10">
      <Suspense fallback={<p className="text-center text-ink-500">Chargement…</p>}><Receipt searchParams={searchParams} /></Suspense>
    </main>
  );
}
