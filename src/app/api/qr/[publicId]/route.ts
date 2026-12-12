import { APP_NAME } from "@/config/app";
import { getPublicPaymentByLink } from "@/lib/encashments/queries";
import { getBaseUrl } from "@/lib/http/base-url";
import { formatCents } from "@/lib/money/parse";
import { printableQr } from "@/lib/qr";
import { slugify } from "@/lib/organizations/application";

/** QR code imprimable d'un lien de paiement : ?format=affiche (A5) ou ?format=carte. */
export async function GET(request: Request, { params }: { params: Promise<{ publicId: string }> }) {
  const { publicId } = await params;
  const format = new URL(request.url).searchParams.get("format") === "carte" ? "carte" : "affiche";
  const payment = await getPublicPaymentByLink(publicId);
  if (!payment) return new Response("Lien introuvable ou inactif", { status: 404 });
  const url = `${await getBaseUrl()}/payer/${publicId}`;
  const price = payment.encashment.price_cents ? formatCents(payment.encashment.price_cents) : "";
  const svg = await printableQr({
    url, format, appName: APP_NAME, title: payment.encashment.title,
    subtitle: [payment.professional.public_name, price].filter(Boolean).join(" · "),
    cause: payment.encashment.cause,
  });
  return new Response(svg, {
    headers: {
      "content-type": "image/svg+xml; charset=utf-8",
      "content-disposition": `attachment; filename="qr-${slugify(payment.encashment.title)}-${format}.svg"`,
    },
  });
}
