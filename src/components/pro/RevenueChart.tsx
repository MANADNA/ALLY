import type { DayPoint } from "@/lib/pro-dashboard/sales";
import { formatCents } from "@/lib/money/parse";

const W = 640;
const H = 200;
const PAD = { top: 16, right: 8, bottom: 24, left: 8 };

function shortDay(day: string): string {
  const [, m, d] = day.split("-");
  return `${Number(d)}/${Number(m)}`;
}

/**
 * Courbe du chiffre d'affaires quotidien (une seule série, barres fines arrondies).
 * Rendu côté serveur en SVG ; chaque barre a une zone de survol plus large avec infobulle.
 */
export function RevenueChart({ points }: { points: DayPoint[] }) {
  const max = Math.max(...points.map((p) => p.revenueCents), 0);
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const slot = innerW / Math.max(points.length, 1);
  const barW = Math.max(3, Math.min(18, slot - 4));
  const labelEvery = Math.ceil(points.length / 6);
  const total = points.reduce((n, p) => n + p.revenueCents, 0);

  return (
    <figure className="flex flex-col gap-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img"
        aria-label={`Chiffre d'affaires par jour sur ${points.length} jours : ${formatCents(total)} au total`}>
        {[0.5, 1].map((f) => (
          <line key={f} x1={PAD.left} x2={W - PAD.right} y1={PAD.top + innerH * (1 - f)} y2={PAD.top + innerH * (1 - f)}
            stroke="#dbe6ff" strokeDasharray="3 4" />
        ))}
        <line x1={PAD.left} x2={W - PAD.right} y1={PAD.top + innerH} y2={PAD.top + innerH} stroke="#bcd0ff" />
        {points.map((p, i) => {
          const h = max > 0 ? Math.max(p.revenueCents > 0 ? 3 : 0, (p.revenueCents / max) * innerH) : 0;
          const x = PAD.left + i * slot + (slot - barW) / 2;
          const y = PAD.top + innerH - h;
          return (
            <g key={p.day} className="group">
              <title>{`${shortDay(p.day)} : ${formatCents(p.revenueCents)} de ventes, ${formatCents(p.ngoCents)} reversés`}</title>
              <rect x={PAD.left + i * slot} y={PAD.top} width={slot} height={innerH} fill="transparent" />
              <rect x={PAD.left + i * slot} y={PAD.top} width={slot} height={innerH} className="fill-brand-50 opacity-0 group-hover:opacity-100" />
              {h > 0 && <path d={`M${x},${y + h} V${y + Math.min(4, h)} Q${x},${y} ${x + Math.min(4, barW / 2)},${y} H${x + barW - Math.min(4, barW / 2)} Q${x + barW},${y} ${x + barW},${y + Math.min(4, h)} V${y + h} Z`}
                className="fill-brand-500 group-hover:fill-brand-700" />}
              {i % labelEvery === labelEvery - 1 || i === points.length - 1 ? (
                <text x={PAD.left + i * slot + slot / 2} y={H - 6} textAnchor="middle" className="fill-ink-500 text-[11px]">{shortDay(p.day)}</text>
              ) : null}
            </g>
          );
        })}
        {max > 0 && (
          <text x={W - PAD.right} y={PAD.top - 4} textAnchor="end" className="fill-ink-500 text-[11px]">max. {formatCents(max)} / jour</text>
        )}
      </svg>
      {max === 0 && <figcaption className="text-center text-xs text-ink-500">Aucune vente sur la période : la courbe se remplira dès la première.</figcaption>}
    </figure>
  );
}
