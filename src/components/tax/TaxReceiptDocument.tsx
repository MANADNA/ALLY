import { APP_NAME } from "@/config/app";
import { formatCents } from "@/lib/money/parse";
import { ORG_KINDS, type OrgKind } from "@/lib/tax-receipts/rules";
import type { TaxReceipt } from "@/lib/tax-receipts/queries";
import { centsToFrenchWords } from "@/lib/tax-receipts/words";

function day(iso: string): string {
  return new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso)
    .toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", year: "numeric" });
}

function Box({ checked, children }: { checked: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <span aria-hidden className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center border border-ink-700 text-[11px] font-bold leading-none">
        {checked ? "X" : ""}
      </span>
      <span>{children}</span>
    </li>
  );
}

/**
 * Reçu au titre des dons à certains organismes d'intérêt général (articles 200 et 238 bis du CGI),
 * mentions reprises du modèle Cerfa n° 11580. Émis par l'association ; la plateforme agit comme mandataire.
 */
export function TaxReceiptDocument({ r }: { r: TaxReceipt }) {
  const kind = (r.org_kind in ORG_KINDS ? ORG_KINDS[r.org_kind as OrgKind] : r.org_kind);
  return (
    <article className="flex flex-col gap-5 bg-white p-6 text-sm text-ink-900 sm:p-8 print:p-0">
      {r.cancelled_at && (
        <p className="rounded-xl bg-danger-50 px-4 py-3 font-bold text-danger-700">
          Reçu annulé le {day(r.cancelled_at)} : {r.cancel_reason}
        </p>
      )}
      <header className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-ink-900 pb-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-ink-500">Modèle Cerfa n° 11580</p>
          <h1 className="text-xl font-extrabold">Reçu au titre des dons à certains organismes d’intérêt général</h1>
          <p className="text-xs text-ink-500">Articles 200, 238 bis et 978 du code général des impôts</p>
        </div>
        <p className="text-right font-bold">Numéro d’ordre du reçu<br /><span className="text-lg">{r.receipt_number}</span></p>
      </header>

      <section className="flex flex-col gap-2">
        <h2 className="bg-ink-900 px-2 py-1 text-xs font-bold uppercase tracking-wide text-white">Bénéficiaire des versements</h2>
        <p><b>Nom ou dénomination :</b> {r.org_name}</p>
        <p><b>Adresse :</b> {r.org_address}</p>
        {(r.org_siren || r.org_rna) && <p><b>{r.org_siren ? "SIREN" : "RNA"} :</b> {r.org_siren ?? r.org_rna}</p>}
        <p><b>Objet :</b> {r.org_object}</p>
        <p><b>Qualité de l’organisme :</b></p>
        <ul className="flex flex-col gap-1 pl-1">
          <Box checked>{kind}{r.org_kind_detail ? ` (${r.org_kind_detail})` : ""}</Box>
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="bg-ink-900 px-2 py-1 text-xs font-bold uppercase tracking-wide text-white">Donateur</h2>
        <p><b>Nom et prénom :</b> {r.donor_name}</p>
        <p><b>Adresse :</b> {r.donor_address_line1}, {r.donor_postal_code} {r.donor_city}{r.donor_country && r.donor_country !== "France" ? `, ${r.donor_country}` : ""}</p>
      </section>

      <section className="flex flex-col gap-3">
        <p>
          Le bénéficiaire reconnaît avoir reçu au titre des dons et versements ouvrant droit à réduction d’impôt, la somme de :
        </p>
        <p className="rounded-lg border border-ink-300 px-4 py-3 text-lg font-extrabold">{formatCents(r.amount_cents)}</p>
        <p><b>Somme en toutes lettres :</b> {centsToFrenchWords(r.amount_cents)}</p>
        <p><b>Date du versement ou du don :</b> {day(r.donation_date)}</p>
        <p>Le bénéficiaire certifie sur l’honneur que les dons et versements qu’il reçoit ouvrent droit à la réduction d’impôt prévue à l’article :</p>
        <ul className="flex flex-wrap gap-x-6 gap-y-1">
          <Box checked>200 du CGI</Box>
          <Box checked={false}>238 bis du CGI</Box>
          <Box checked={false}>978 du CGI</Box>
        </ul>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <p className="font-bold">Forme du don</p>
            <ul className="mt-1 flex flex-col gap-1">
              <Box checked={false}>Acte authentique</Box>
              <Box checked={false}>Acte sous seing privé</Box>
              <Box checked>Déclaration de don manuel</Box>
              <Box checked={false}>Autres</Box>
            </ul>
          </div>
          <div>
            <p className="font-bold">Nature du don</p>
            <ul className="mt-1 flex flex-col gap-1">
              <Box checked>Numéraire</Box>
              <Box checked={false}>Titres de sociétés cotés</Box>
              <Box checked={false}>Autres</Box>
            </ul>
          </div>
          <div>
            <p className="font-bold">Mode de versement</p>
            <ul className="mt-1 flex flex-col gap-1">
              <Box checked={false}>Remise d’espèces</Box>
              <Box checked={false}>Chèque</Box>
              <Box checked>Virement, prélèvement, carte bancaire</Box>
            </ul>
          </div>
        </div>
      </section>

      <footer className="flex flex-wrap items-end justify-between gap-4 border-t border-ink-300 pt-4">
        <p className="max-w-md text-xs text-ink-500">
          Reçu émis le {day(r.issued_at)} au nom de {r.org_name}, par {APP_NAME} agissant comme mandataire de l’association.
          Seul le don libre du donateur figure sur ce reçu ; le prix de l’achat et la part reversée par le vendeur n’y figurent pas.
        </p>
        <div className="text-right">
          <p className="text-xs text-ink-500">Date et signature</p>
          <p className="font-bold">{r.signatory_name}</p>
          <p>{r.signatory_title}</p>
          <p className="text-xs text-ink-500">le {day(r.issued_at)}</p>
        </div>
      </footer>
    </article>
  );
}
