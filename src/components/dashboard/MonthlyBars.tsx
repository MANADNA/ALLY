import { formatCents } from "@/lib/money/parse";
import type { SeriesPoint } from "@/lib/contributions/aggregate";

/**
 * Histogramme par mois ou par semaine (une seule série : montant reversé aux associations).
 * Barres en HTML pour rester lisibles sur mobile ; survol natif (title) et tableau caché pour les lecteurs d’écran.
 */
export function MonthlyBars({ points, caption }: { points: SeriesPoint[]; caption: string }) {
  const max = Math.max(...points.map((p) => p.cents), 0);
  const last = points.length - 1;
  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="text-sm font-semibold text-ink-700">{caption}</figcaption>
      <div className="flex h-44 items-end gap-2 border-b border-brand-100 sm:gap-3" aria-hidden="true">
        {points.map((p, i) => {
          const pct = max === 0 ? 0 : Math.max(p.cents > 0 ? 3 : 0, Math.round((p.cents / max) * 100));
          return (
            <div key={p.key} title={`${p.label} : ${formatCents(p.cents)}`} className="group flex h-full flex-1 flex-col items-center justify-end gap-1">
              {i === last && p.cents > 0 && <span className="text-xs font-bold whitespace-nowrap text-ink-900">{formatCents(p.cents)}</span>}
              <div style={{ height: `${pct}%` }}
                className={`w-full max-w-16 rounded-t-[4px] transition group-hover:opacity-80 ${i === last ? "bg-brand-600" : "bg-brand-300"}`} />
            </div>
          );
        })}
      </div>
      <div className="flex gap-2 sm:gap-3" aria-hidden="true">
        {points.map((p) => <span key={p.key} className="flex-1 text-center text-xs text-ink-500">{p.label}</span>)}
      </div>
      {max === 0 && <p className="text-center text-xs text-ink-500">Aucun montant sur la période pour l’instant.</p>}
      <table className="sr-only">
        <caption>{caption}</caption>
        <thead><tr><th>Période</th><th>Montant</th></tr></thead>
        <tbody>{points.map((p) => <tr key={p.key}><td>{p.key}</td><td>{formatCents(p.cents)}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}
