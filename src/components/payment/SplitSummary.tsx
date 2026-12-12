import { formatBps, formatCents } from "@/lib/money/parse";
import type { SplitBreakdown } from "@/lib/split";

/** Récapitulatif de répartition, façon ticket (visuels validés). Affichage seulement. */
export function SplitSummary({ split, priceLabel = "Prix", organizationName, showSellerNet = false }: {
  split: SplitBreakdown; priceLabel?: string; organizationName?: string; showSellerNet?: boolean;
}) {
  const rows: [string, number][] = [[priceLabel, split.priceCents]];
  if (split.freeDonationCents) rows.push(["Don à l’association", split.freeDonationCents]);
  if (split.platformTipCents) rows.push(["Contribution à la plateforme (facultative)", split.platformTipCents]);
  return (
    <div className="flex flex-col gap-3 text-sm">
      <dl className="flex flex-col gap-1.5">
        {rows.map(([label, cents]) => (
          <div key={label} className="flex justify-between"><dt className="text-ink-500">{label}</dt><dd className="font-semibold">{formatCents(cents)}</dd></div>
        ))}
        <div className="mt-1 flex justify-between rounded-xl bg-brand-600 px-3 py-2 text-white">
          <dt className="font-semibold">Total payé</dt><dd className="font-bold">{formatCents(split.grossCents)}</dd>
        </div>
      </dl>
      <div className="rounded-xl bg-brand-50 px-3 py-2.5">
        <div className="flex justify-between font-bold text-brand-700">
          <span>♥ Reversé à {organizationName ?? "l’association"}</span><span>{formatCents(split.ngoTotalCents)}</span>
        </div>
        <ul className="mt-1 text-xs text-ink-500">
          {split.ngoShareCents > 0 && <li>{formatBps(split.ngoShareBps)} du prix de vente : {formatCents(split.ngoShareCents)}</li>}
          {split.professionalContributionCents > 0 && <li>Contribution fixe du vendeur : {formatCents(split.professionalContributionCents)}</li>}
          {split.freeDonationCents > 0 && <li>Votre don : {formatCents(split.freeDonationCents)}</li>}
        </ul>
      </div>
      {showSellerNet && (
        <div className="flex justify-between rounded-xl border border-brand-100 px-3 py-2.5 font-bold">
          <span>Vous recevez</span><span>{formatCents(split.professionalNetCents)}</span>
        </div>
      )}
    </div>
  );
}
