import { APP_NAME } from "@/config/app";
import { getBaseUrl } from "@/lib/http/base-url";
import { requireOrganizationMember } from "@/lib/organizations/membership";
import { slugify } from "@/lib/organizations/application";
import { printableQr, qrPng } from "@/lib/qr";

/** QR code de la fiche publique de l'association : ?format=png (image seule), affiche (A5) ou carte (SVG). */
export async function GET(request: Request) {
  const { org } = await requireOrganizationMember();
  if (!org) return new Response("Aucune association rattachée à ce compte", { status: 404 });
  if (org.status !== "validated") return new Response("La fiche publique sera disponible après la validation", { status: 409 });
  const url = `${await getBaseUrl()}/associations/${org.slug}`;
  const format = new URL(request.url).searchParams.get("format");
  const name = `qr-${slugify(org.name)}`;
  if (format === "affiche" || format === "carte") {
    const svg = await printableQr({
      url, format, appName: APP_NAME, title: org.name, subtitle: "Soutenez notre association", cause: null,
      callToAction: "Scannez pour nous découvrir et nous soutenir",
      tagline: "Nos actions, nos résultats et les commerçants qui nous soutiennent",
      footnote: `${APP_NAME} · chaque achat solidaire soutient une association`,
    });
    return new Response(svg, {
      headers: { "content-type": "image/svg+xml; charset=utf-8", "content-disposition": `attachment; filename="${name}-${format}.svg"` },
    });
  }
  const png = await qrPng(url);
  return new Response(png as BodyInit, {
    headers: { "content-type": "image/png", "content-disposition": `attachment; filename="${name}.png"` },
  });
}
