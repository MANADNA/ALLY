import { Suspense } from "react";
import { ConnectPanel } from "@/components/payment/ConnectPanel";
import { getSessionUser } from "@/lib/auth/session";
import { requireProfessional } from "@/lib/encashments/queries";
import { expressDashboardUrl, refreshConnectStatus } from "@/lib/stripe/connect";
import { connectErrorMessage } from "@/lib/stripe/errors";
import { stripeConfigured } from "@/lib/stripe/server";
import { canReceiveTransfers } from "@/lib/stripe/mode";
import { payoutSummary, releaseWaitingPayouts } from "@/lib/payments/payouts-summary";
import { PayoutSummaryCard } from "@/components/payment/PayoutSummaryCard";
import { startProOnboarding } from "./actions";

async function Content({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { pro } = await requireProfessional();
  const sp = await searchParams;
  const isAdmin = (await getSessionUser())?.roles.includes("admin") ?? false;
  let status = { detailsSubmitted: pro.stripe_details_submitted, payoutsEnabled: pro.stripe_payouts_enabled, transfersActive: pro.stripe_transfers_active };
  const ready = stripeConfigured();
  if (ready && pro.stripe_account_id) {
    status = (await refreshConnectStatus({ table: "professional_profiles", id: pro.id }, pro.stripe_account_id).catch(() => null)) ?? status;
  }
  const canReceive = canReceiveTransfers(status);
  // Inscription terminée : les virements qui attendaient partent maintenant.
  if (ready && canReceive) await releaseWaitingPayouts({ professionalId: pro.id });
  const summary = await payoutSummary({ professionalId: pro.id });
  const dashboardUrl = ready && pro.stripe_account_id && status.detailsSubmitted ? await expressDashboardUrl(pro.stripe_account_id) : null;
  return (
    <>
      <PayoutSummaryCard summary={summary} canReceive={canReceive} />
      <ConnectPanel status={status} hasAccount={Boolean(pro.stripe_account_id)} stripeReady={ready} action={startProOnboarding}
      dashboardUrl={dashboardUrl} who="pro" error={connectErrorMessage(sp.erreur, sp.detail, isAdmin)} />
    </>
  );
}

export default function PaymentsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  return (
    <main className="flex max-w-3xl flex-col gap-5">
      <h1 className="text-2xl font-extrabold">Paiements</h1>
      <Suspense fallback={<p className="text-ink-500">Chargement…</p>}><Content searchParams={searchParams} /></Suspense>
    </main>
  );
}
