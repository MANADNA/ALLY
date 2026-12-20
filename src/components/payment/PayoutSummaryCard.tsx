import { Card } from "@/components/ui/Card";
import { formatEuros } from "@/lib/split";
import type { PayoutSummary } from "@/lib/payments/payouts-summary";

/** Résumé des virements reçus et en attente, sur la page Paiements du pro ou de l'ONG. */
export function PayoutSummaryCard({ summary, canReceive }: { summary: PayoutSummary; canReceive: boolean }) {
  if (summary.sentCents === 0 && summary.waitingCount === 0) return null;
  return (
    <Card>
      <h2 className="text-lg font-bold">Virements</h2>
      <dl className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <dt className="text-sm text-ink-500">Déjà envoyés sur votre compte Stripe</dt>
          <dd className="text-2xl font-extrabold">{formatEuros(summary.sentCents)}</dd>
        </div>
        <div>
          <dt className="text-sm text-ink-500">En attente</dt>
          <dd className="text-2xl font-extrabold">{formatEuros(summary.waitingCents)}</dd>
        </div>
      </dl>
      {summary.waitingCount > 0 && (
        <p className="mt-3 text-sm text-ink-700">
          {canReceive
            ? "Les virements en attente sont relancés automatiquement chaque jour."
            : "Ces montants vous sont réservés : terminez votre inscription Stripe ci-dessous pour les recevoir."}
        </p>
      )}
    </Card>
  );
}
