import Link from "next/link";
import { Suspense } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { formatCents } from "@/lib/money/parse";
import { formatCount } from "@/lib/organizations/content";
import { requireOrganizationMember } from "@/lib/organizations/membership";
import { getTaxReceiptSettings, listOrganizationReceipts } from "@/lib/tax-receipts/queries";
import { activationState } from "@/lib/tax-receipts/rules";
import { Loading, NoOrganization, PageHeader } from "../_components/Shared";
import { stopTaxReceipts } from "./actions";
import { MandateForm } from "./MandateForm";

/** Les documents de l'association : QR code, attestation de reversement, reçus fiscaux. */
async function Documents() {
  const { org } = await requireOrganizationMember();
  if (!org) return <NoOrganization />;
  const [settings, receipts] = await Promise.all([getTaxReceiptSettings(org.id), listOrganizationReceipts(org.id)]);
  const state = settings ? activationState(settings) : null;
  const active = receipts.filter((r) => !r.cancelled_at);

  return (
    <>
      <PageHeader eyebrow="Espace association" title="Mes documents" />
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col items-start gap-3">
          <h2 className="text-lg font-bold">Mon QR code</h2>
          <p className="text-sm text-ink-700">Il ouvre votre fiche publique. Imprimez l’affiche pour votre stand ou téléchargez l’image pour vos flyers.</p>
          <ButtonLink href="/ong/qr-code">Télécharger mon QR code</ButtonLink>
        </Card>
        <Card className="flex flex-col items-start gap-3">
          <h2 className="text-lg font-bold">Attestation de reversement</h2>
          <p className="text-sm text-ink-700">Les montants reçus sur une période, en PDF. À montrer à vos donateurs et aux commerçants qui vous soutiennent.</p>
          <ButtonLink href="/ong/attestation">Créer une attestation</ButtonLink>
        </Card>
      </div>

      <Card id="recus-fiscaux" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-lg font-bold">Reçus fiscaux automatiques</h2>
          {state === "active" && <Badge tone="success">Actifs</Badge>}
          {state === "pending" && <Badge tone="warning">En cours de vérification</Badge>}
          {state === "refused" && <Badge tone="neutral">Non validés</Badge>}
        </div>
        <p className="text-sm text-ink-700">
          Quand un client ajoute un <b>don libre</b> pour vous, il peut recevoir un reçu fiscal à votre nom, sans travail de votre part.
          Le reçu ne porte que ce don : la part reversée par le commerçant n’y figure pas.
        </p>

        {!settings && <p className="text-sm text-ink-500">Cette fonction ouvre très bientôt.</p>}

        {state === "active" && (
          <>
            <p className="text-sm text-ink-700">
              {formatCount(active.length)} reçu{active.length > 1 ? "s" : ""} émis à votre nom
              {active.length > 0 && <>, pour {formatCents(active.reduce((a, r) => a + r.amount_cents, 0))}</>}.
            </p>
            <div className="flex flex-wrap gap-2">
              <ButtonLink href="/ong/recus-fiscaux" variant="secondary">Voir les reçus émis</ButtonLink>
              <form action={stopTaxReceipts}><Button type="submit" variant="secondary">Arrêter les reçus</Button></form>
            </div>
          </>
        )}
        {state === "pending" && (
          <p className="rounded-xl bg-warning-50 px-4 py-3 text-sm text-ink-700">
            Votre demande est bien reçue. L’équipe vérifie votre habilitation ; les reçus partiront ensuite automatiquement.
          </p>
        )}
        {state === "refused" && (
          <p className="rounded-xl bg-warning-50 px-4 py-3 text-sm text-ink-700">
            L’équipe n’a pas pu confirmer votre habilitation.{org.review_note && <> Message : {org.review_note}</>} Vous pouvez envoyer un justificatif ci-dessous.
          </p>
        )}
        {settings && state !== "active" && (
          <details open={state === "off"} className="group">
            <summary className="cursor-pointer text-sm font-semibold text-brand-600">
              {state === "off" ? "Activer les reçus fiscaux" : "Modifier ma demande"}
            </summary>
            <div className="mt-4">
              <MandateForm
                needsAddress={!settings.address_line1 || !settings.postal_code || !settings.city}
                hasDocument={Boolean(settings.tax_receipt_document_path)}
                initial={{
                  orgKind: settings.tax_receipt_org_kind ?? "", orgKindDetail: settings.tax_receipt_org_kind_detail ?? "",
                  object: settings.tax_receipt_object ?? "", signatoryName: settings.tax_receipt_signatory_name ?? "",
                  signatoryTitle: settings.tax_receipt_signatory_title ?? "",
                }}
              />
            </div>
          </details>
        )}
        {state !== "active" && receipts.length > 0 && (
          <Link href="/ong/recus-fiscaux" className="text-sm font-semibold text-brand-600">Voir les reçus déjà émis</Link>
        )}
      </Card>
    </>
  );
}

export default function DocumentsPage() {
  return <main className="flex max-w-5xl flex-col gap-6"><Suspense fallback={<Loading />}><Documents /></Suspense></main>;
}
