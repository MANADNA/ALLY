import Link from "next/link";
import { Suspense } from "react";
import { PrintButton } from "@/components/PrintButton";
import { Card } from "@/components/ui/Card";
import { APP_NAME } from "@/config/app";
import { getBaseUrl } from "@/lib/http/base-url";
import { requireOrganizationMember } from "@/lib/organizations/membership";
import { printableQr } from "@/lib/qr";
import { Loading, NoOrganization, PageHeader } from "../_components/Shared";

const download = "inline-flex items-center justify-center rounded-xl border border-brand-200 bg-white px-4 py-2.5 text-sm font-semibold text-brand-700 hover:bg-brand-50";

/** Le QR code de l'association : il ouvre sa fiche publique. À imprimer (affiche A5) ou à télécharger (image). */
async function QrCode() {
  const { org } = await requireOrganizationMember();
  if (!org) return <NoOrganization />;
  if (org.status !== "validated") {
    return (
      <>
        <PageHeader eyebrow="Documents" title="Mon QR code" />
        <Card><p className="text-sm text-ink-700">Votre QR code sera disponible dès que votre association aura été validée par l’équipe.</p></Card>
      </>
    );
  }
  const url = `${await getBaseUrl()}/associations/${org.slug}`;
  const poster = await printableQr({
    url, format: "affiche", appName: APP_NAME, title: org.name, subtitle: "Soutenez notre association", cause: null,
    callToAction: "Scannez pour nous découvrir et nous soutenir",
    tagline: "Nos actions, nos résultats et les commerçants qui nous soutiennent",
      footnote: `${APP_NAME} · chaque achat solidaire soutient une association`,
  });
  return (
    <>
      {/* Impression : l'affiche seule, au format A5, sans marge. */}
      <style>{`@media print { @page { size: 148mm 210mm; margin: 0; } }`}</style>
      <div className="flex flex-col gap-4 print:hidden">
        <Link href="/ong/documents" className="text-sm font-semibold text-brand-600">← Mes documents</Link>
        <PageHeader eyebrow="Documents" title="Mon QR code" />
        <p className="max-w-2xl text-sm text-ink-700">
          Ce QR code ouvre votre fiche publique sur {APP_NAME} : <span className="break-all font-semibold">{url}</span>.
          Affichez-le à votre stand, sur vos flyers ou dans vos e-mails.
        </p>
        <div className="flex flex-wrap gap-2">
          <PrintButton label="Imprimer l’affiche / PDF" />
          {/* Téléchargements de fichiers (route.ts) : <a> voulu. */}
          <a href="/ong/qr-code/fichier?format=png" download className={download}>Télécharger l’image (PNG)</a>
          <a href="/ong/qr-code/fichier?format=affiche" download className={download}>Affiche pour imprimeur (SVG)</a>
        </div>
      </div>
      <Card className="mx-auto w-full max-w-md overflow-hidden p-0! print:max-w-none print:rounded-none print:border-0 print:shadow-none">
        <div className="[&>svg]:h-auto [&>svg]:w-full print:[&>svg]:h-[210mm] print:[&>svg]:w-[148mm]" dangerouslySetInnerHTML={{ __html: poster }} />
      </Card>
    </>
  );
}

export default function QrCodePage() {
  return <main className="flex max-w-5xl flex-col gap-6 print:gap-0"><Suspense fallback={<Loading />}><QrCode /></Suspense></main>;
}
