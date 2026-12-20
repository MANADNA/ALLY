import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { formatCents } from "@/lib/money/parse";
import { SALE_STATUS_LABELS, type Sale, type SaleStatus } from "@/lib/pro-dashboard/sales";

const TONES: Record<SaleStatus, "success" | "warning" | "danger" | "neutral" | "brand"> = {
  confirming: "brand", succeeded: "success", pending: "neutral", partially_refunded: "warning",
  refunded: "neutral", disputed: "danger", failed: "danger",
};

export function saleDate(iso: string, withTime = true): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris", day: "numeric", month: "short", year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(iso));
}

export function SaleStatusBadge({ status }: { status: SaleStatus }) {
  return <Badge tone={TONES[status]}>{SALE_STATUS_LABELS[status]}</Badge>;
}

/** Liste des ventes : tableau sur ordinateur, cartes empilées sur téléphone. */
export function SalesTable({ sales }: { sales: Sale[] }) {
  return (
    <div className="overflow-hidden rounded-[var(--radius-card)] border border-brand-100 bg-white">
      <table className="hidden w-full text-sm md:table">
        <thead className="whitespace-nowrap bg-surface text-left text-xs font-semibold uppercase tracking-wide text-ink-500">
          <tr>
            <th className="px-4 py-3">Date</th>
            <th className="px-4 py-3">Vente</th>
            <th className="px-4 py-3">Association</th>
            <th className="px-4 py-3 text-right">Prix</th>
            <th className="px-4 py-3 text-right">Reversé</th>
            <th className="px-4 py-3 text-right">Votre net</th>
            <th className="px-4 py-3">Statut</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-brand-50">
          {sales.map((s) => (
            <tr key={s.key} className="hover:bg-brand-50/50">
              <td className="whitespace-nowrap px-4 py-3 text-ink-500">{saleDate(s.createdAt)}</td>
              <td className="px-4 py-3 font-semibold">
                <Link href={`/pro/ventes/${s.key}`} className="hover:text-brand-600">{s.encashmentTitle}</Link>
              </td>
              <td className="px-4 py-3 text-ink-700">{s.organizationName}</td>
              <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{formatCents(s.priceCents)}</td>
              <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-brand-700 tabular-nums">♥ {formatCents(s.ngoTotalCents)}</td>
              <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums">{formatCents(s.professionalNetCents)}</td>
              <td className="whitespace-nowrap px-4 py-3"><SaleStatusBadge status={s.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="divide-y divide-brand-50 md:hidden">
        {sales.map((s) => (
          <li key={s.key}>
            <Link href={`/pro/ventes/${s.key}`} className="flex flex-col gap-1.5 px-4 py-3">
              <div className="flex items-start justify-between gap-3">
                <span className="font-semibold">{s.encashmentTitle}</span>
                <span className="font-bold tabular-nums">{formatCents(s.priceCents)}</span>
              </div>
              <div className="flex items-center justify-between gap-3 text-xs text-ink-500">
                <span>{saleDate(s.createdAt)} · {s.organizationName}</span>
                <span className="whitespace-nowrap font-semibold text-brand-700">♥ {formatCents(s.ngoTotalCents)}</span>
              </div>
              <div><SaleStatusBadge status={s.status} /></div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
