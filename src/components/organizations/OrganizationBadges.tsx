import { Badge } from "@/components/ui/Badge";
import { APP_NAME } from "@/config/app";
import type { OrganizationSummary } from "@/lib/organizations/queries";

/**
 * Badges d’une ONG. Règle (spec §4.2) : une association non habilitée est signalée clairement
 * et n’est jamais présentée comme habilitée. Aucune promesse de reçu fiscal tant que le
 * cadre n’est pas validé (§9) : on indique seulement le statut vérifié.
 */
export function OrganizationBadges({ org }: { org: Pick<OrganizationSummary, "label_granted_at" | "tax_receipt_status" | "is_sample"> }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {org.is_sample && <Badge tone="warning">Exemple fictif</Badge>}
      {org.label_granted_at && <Badge tone="brand">♥ Label {APP_NAME}</Badge>}
      {org.tax_receipt_status === "eligible" && <Badge tone="success">Habilitée aux reçus fiscaux (vérifié)</Badge>}
      {org.tax_receipt_status === "not_eligible" && <Badge tone="neutral">Ne délivre pas de reçu fiscal</Badge>}
      {org.tax_receipt_status === "unknown" && <Badge tone="neutral">Statut fiscal non vérifié</Badge>}
    </div>
  );
}

export function TransparencyMeter({ score }: { score: number | null }) {
  if (score === null) return <span className="text-xs text-ink-500">Transparence : non évaluée</span>;
  return (
    <div className="flex items-center gap-2" title="Indicateur de transparence sur 100">
      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-brand-100">
        <div className="h-full rounded-full bg-brand-600" style={{ width: `${score}%` }} />
      </div>
      <span className="text-xs font-semibold text-ink-700">{score}/100</span>
    </div>
  );
}
