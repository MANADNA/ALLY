import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { STATUS_LABELS, type Contribution } from "@/lib/contributions/aggregate";
import { formatCents } from "@/lib/money/parse";

export function formatDate(iso: string, withTime = false): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris", day: "numeric", month: "short", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(iso));
}

/**
 * Liste de paiements solidaires. Vue « ong » : qui a vendu et combien l’association reçoit.
 * Vue « particulier » : ce que la personne a payé, à qui, et ce qui est allé à l’association.
 */
export function ContributionTable({ items, view, receiptHref }: {
  items: Contribution[]; view: "ong" | "particulier"; receiptHref?: (c: Contribution) => string;
}) {
  return (
    <div className="overflow-hidden rounded-[var(--radius-card)] border border-brand-100 bg-white">
      <ul className="divide-y divide-brand-50">
        {items.map((c) => (
          <li key={`${c.source}-${c.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 sm:flex-nowrap">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-ink-900">
                {view === "ong" ? c.professionalName : c.encashmentTitle}
                <span className="font-normal text-ink-500"> · {view === "ong" ? c.encashmentTitle : c.professionalName}</span>
              </p>
              <p className="text-xs text-ink-500">
                {formatDate(c.createdAt, true)}
                {view === "particulier" && <> · pour <b className="font-semibold text-ink-700">{c.organizationName}</b></>}
                {c.freeDonationCents > 0 && <> · dont don libre {formatCents(c.freeDonationCents)}</>}
              </p>
            </div>
            <Badge tone={c.status === "refunded" || c.status === "disputed" ? "warning" : "success"}>{STATUS_LABELS[c.status]}</Badge>
            <div className="text-right">
              <p className="font-extrabold text-brand-700">♥ {formatCents(c.ngoTotalCents)}</p>
              {view === "particulier" && <p className="text-xs text-ink-500">payé {formatCents(c.grossCents)}</p>}
            </div>
            {receiptHref && (
              <Link href={receiptHref(c)} className="text-xs font-semibold text-brand-600 underline">Justificatif</Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
