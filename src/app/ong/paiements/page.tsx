import { Suspense } from "react";
import { ConnectPanel } from "@/components/payment/ConnectPanel";
import { Card } from "@/components/ui/Card";
import { requireRole } from "@/lib/auth/session";
import { getMyOrganization } from "@/lib/organizations/queries";
import { expressDashboardUrl, refreshConnectStatus } from "@/lib/stripe/connect";
import { connectErrorMessage } from "@/lib/stripe/errors";
import { stripeConfigured } from "@/lib/stripe/server";
import { canReceiveTransfers } from "@/lib/stripe/mode";
import { payoutSummary, releaseWaitingPayouts } from "@/lib/payments/payouts-summary";
import { PayoutSummaryCard } from "@/components/payment/PayoutSummaryCard";
import { startOrgOnboarding } from "./actions";

async function Content({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireRole("ngo_member");
  const org = await getMyOrganization(user.id);
  const sp = await searchParams;
  const isAdmin = user.roles.includes("admin");
  if (!org) return <Card><p className="text-sm text-ink-700">Aucune association n’est rattachée à votre compte.</p></Card>;
  if (org.status !== "validated") {
    return <Card><p className="text-sm text-ink-700">Les paiements s’activent une fois votre association validée par notre équipe.</p></Card>;
  }
  let status = { detailsSubmitted: org.stripe_details_submitted, payoutsEnabled: org.stripe_payouts_enabled, transfersActive: org.stripe_transfers_active };
  const ready = stripeConfigured();
  if (ready && org.stripe_account_id) {
    status = (await refreshConnectStatus({ table: "organizations", id: org.id }, org.stripe_account_id).catch(() => null)) ?? status;
  }
  const canReceive = canReceiveTransfers(status);
  // Inscription terminée : les virements qui attendaient partent maintenant.
  if (ready && canReceive) await releaseWaitingPayouts({ organizationId: org.id });
  const summary = await payoutSummary({ organizationId: org.id });
  const dashboardUrl = ready && org.stripe_account_id && status.detailsSubmitted ? await expressDashboardUrl(org.stripe_account_id) : null;
  return (
    <>
      <PayoutSummaryCard summary={summary} canReceive={canReceive} />
      <ConnectPanel status={status} hasAccount={Boolean(org.stripe_account_id)} stripeReady={ready} action={startOrgOnboarding}
      dashboardUrl={dashboardUrl} who="ong" error={connectErrorMessage(sp.erreur, sp.detail, isAdmin)} />
    </>
  );
}

export default function OrgPaymentsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  return (
    <main className="flex max-w-3xl flex-col gap-5">
      <h1 className="text-2xl font-extrabold">Paiements</h1>
      <Suspense fallback={<p className="text-ink-500">Chargement…</p>}><Content searchParams={searchParams} /></Suspense>
    </main>
  );
}
