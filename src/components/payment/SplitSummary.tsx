import { formatBps, formatCents } from "@/lib/money/parse";
import type { SplitBreakdown } from "@/lib/split";

/** Récapitulatif de répartition, façon ticket (visuels validés). Affichage seulement. */
export function SplitSummary({ split, priceLabel = "Prix", organizationName, showSellerNet = false }: {
  split: SplitBreakdown; priceLabel?: string; organizationName?: string; showSellerNet?: boolean;
}) {
  const rows: [string, number][] = [[priceLabel, split.priceCents]];
  if (split.freeDonationCents) rows.push(["Don à l’association", split.freeDonationCents]);
  if (split.platformTipCents) rows.push(["Contribution à la plateforme (facultative)", split.platformTipCents]);
  // Largeurs de la barre en dixièmes de pour cent, calculées en entiers (affichage seulement).
  const tenths = (cents: number) => (split.grossCents > 0 ? Math.round((cents * 1000) / split.grossCents) : 0);
  const ngoW = tenths(split.ngoTotalCents);
  const tipW = tenths(split.platformTipCents);
  return (
    <div className="flex flex-col gap-3 text-sm">
      <div aria-hidden="true" className="flex h-10 overflow-hidden rounded-xl border-[1.5px] border-ink-900">
        <div className="grow-x bg-ink-900 transition-[width] duration-700" style={{ width: `${(1000 - ngoW - tipW) / 10}%` }} />
        <div className="grow-x border-l-[1.5px] border-ink-900 bg-citron transition-[width] duration-700" style={{ width: `${ngoW / 10}%` }} />
        {tipW > 0 && <div className="grow-x border-l-[1.5px] border-ink-900 bg-brand-300 transition-[width] duration-700" style={{ width: `${tipW / 10}%` }} />}
      </div>
      <dl className="flex flex-col gap-1.5">
        {rows.map(([label, cents]) => (
          <div key={label} className="flex justify-between"><dt className="text-ink-700">{label}</dt><dd className="font-semibold">{formatCents(cents)}</dd></div>
        ))}
        <div className="mt-1 flex justify-between rounded-xl bg-ink-900 px-3 py-2 text-cream">
          <dt className="font-semibold">Total payé</dt><dd className="font-bold">{formatCents(split.grossCents)}</dd>
        </div>
      </dl>
      <div className="rounded-xl bg-citron px-3 py-2.5">
        <div className="flex justify-between font-bold text-ink-900">
          <span>♥ Reversé à {organizationName ?? "l’association"}</span><span>{formatCents(split.ngoTotalCents)}</span>
        </div>
        <ul className="mt-1 text-sm text-ink-700">
          {split.ngoShareCents > 0 && <li>{formatBps(split.ngoShareBps)} du prix de vente : {formatCents(split.ngoShareCents)}</li>}
          {split.professionalContributionCents > 0 && <li>Contribution fixe du vendeur : {formatCents(split.professionalContributionCents)}</li>}
          {split.freeDonationCents > 0 && <li>Votre don : {formatCents(split.freeDonationCents)}</li>}
        </ul>
      </div>
      {showSellerNet && (
        <div className="flex justify-between rounded-xl border-[1.5px] border-ink-900 px-3 py-2.5 font-bold">
          <span>Vous recevez</span><span>{formatCents(split.professionalNetCents)}</span>
        </div>
      )}
    </div>
  );
}
