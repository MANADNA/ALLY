import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OrganizationBadges } from "@/components/organizations/OrganizationBadges";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { getOrganizationForReview, listCategories, listOrganizationHistory } from "@/lib/organizations/queries";
import { availableActions, STATUS_LABELS } from "@/lib/organizations/status";
import { getTaxReceiptSettings, signedDocumentUrl } from "@/lib/tax-receipts/queries";
import { activationState, ORG_KINDS, type OrgKind } from "@/lib/tax-receipts/rules";
import { ReviewPanel } from "./ReviewPanel";
import { TaxReviewPanel } from "./TaxReviewPanel";

const TAX_STATE_LABEL = { off: "Pas de demande", pending: "Demande à vérifier", active: "Actifs", refused: "Refusés" } as const;

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <>
      <dt className="text-ink-500">{label}</dt>
      <dd className="font-medium text-ink-900">{value || "—"}</dd>
    </>
  );
}

async function Details({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [org, categories, history, tax] = await Promise.all([
    getOrganizationForReview(id), listCategories(), listOrganizationHistory(id), getTaxReceiptSettings(id),
  ]);
  const taxDocUrl = await signedDocumentUrl(tax?.tax_receipt_document_path ?? null);
  if (!org) notFound();
  const cats = org.categories
    .map((c) => `${categories.find((k) => k.id === c.category_id)?.name ?? "?"}${c.is_primary ? " (principale)" : ""}`)
    .join(", ");

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold">{org.name}</h1>
        <Badge tone="brand">{STATUS_LABELS[org.status]}</Badge>
      </div>
      <OrganizationBadges org={org} />

      <Card>
        <h2 className="mb-3 font-bold">Informations déclarées</h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          <Row label="SIREN" value={org.siren} />
          <Row label="RNA" value={org.rna} />
          <Row label="Site" value={org.website && <a className="text-brand-600 underline" href={org.website} target="_blank" rel="noopener noreferrer">{org.website}</a>} />
          <Row label="Contact" value={org.contact_email} />
          <Row label="Rubriques" value={cats} />
          <Row label="Se déclare habilitée" value={org.claims_tax_receipts ? "Oui (justificatif à vérifier)" : "Non"} />
          <Row label="Justificatif fiscal" value={org.tax_receipt_proof_path} />
          <Row label="Dernière note" value={org.review_note} />
        </dl>
        {org.description && <p className="mt-4 whitespace-pre-line text-sm text-ink-700">{org.description}</p>}
        <p className="mt-4 text-xs text-ink-500">
          À vérifier avant validation : existence légale (SIREN/RNA), gouvernance, comptes publics, absence de litige connu.
        </p>
      </Card>

      <Card>
        <h2 className="mb-3 font-bold">Décision</h2>
        <ReviewPanel orgId={org.id} status={org.status} actions={availableActions(org.status)} taxStatus={org.tax_receipt_status} />
      </Card>

      {tax && tax.tax_receipt_mandate_at && (
        <Card>
          <h2 className="mb-3 font-bold">Reçus fiscaux : {TAX_STATE_LABEL[activationState(tax)]}</h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            <Row label="Mandat donné le" value={new Date(tax.tax_receipt_mandate_at).toLocaleString("fr-FR", { timeZone: "Europe/Paris" })} />
            <Row label="Qualité" value={`${tax.tax_receipt_org_kind && tax.tax_receipt_org_kind in ORG_KINDS ? ORG_KINDS[tax.tax_receipt_org_kind as OrgKind] : tax.tax_receipt_org_kind ?? ""}${tax.tax_receipt_org_kind_detail ? ` (${tax.tax_receipt_org_kind_detail})` : ""}`} />
            <Row label="Objet" value={tax.tax_receipt_object} />
            <Row label="Signataire" value={[tax.tax_receipt_signatory_name, tax.tax_receipt_signatory_title].filter(Boolean).join(", ")} />
            <Row label="Adresse" value={[tax.address_line1, tax.postal_code, tax.city].filter(Boolean).join(" ")} />
            <Row label="Document" value={taxDocUrl ? <a className="text-brand-600 underline" href={taxDocUrl} target="_blank" rel="noopener noreferrer">Ouvrir (lien valable 10 min)</a> : "Aucun envoyé"} />
          </dl>
          <p className="mt-3 text-xs text-ink-500">
            À vérifier : rescrit fiscal ou objet et activité d’intérêt général (non lucratif, gestion désintéressée, pas au profit d’un cercle restreint).
            Vérifier aussi sur l’annuaire des entreprises (data.gouv) que l’association existe.
          </p>
          <div className="mt-4"><TaxReviewPanel orgId={org.id} defaultProof={tax.tax_receipt_proof_path ?? tax.tax_receipt_document_path ?? ""} /></div>
        </Card>
      )}

      <Card>
        <h2 className="mb-3 font-bold">Historique (journal d’audit)</h2>
        {history.length === 0 ? <p className="text-sm text-ink-500">Aucune action enregistrée.</p> : (
          <ul className="flex flex-col gap-2 text-sm">
            {history.map((h) => (
              <li key={h.id} className="flex flex-col border-b border-brand-50 pb-2 sm:flex-row sm:gap-3">
                <span className="text-ink-500">{new Date(h.created_at).toLocaleString("fr-FR", { timeZone: "Europe/Paris" })}</span>
                <span className="font-semibold">{h.action.replace("organization.", "")}</span>
                {h.after?.note && <span className="text-ink-700">« {h.after.note} »</span>}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

export default function AdminOrganizationPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="flex max-w-3xl flex-col gap-5">
      <Link href="/admin/ong" className="text-sm font-semibold text-brand-600">← File de validation</Link>
      <Suspense fallback={<p className="text-ink-500">Chargement…</p>}><Details params={params} /></Suspense>
    </main>
  );
}
