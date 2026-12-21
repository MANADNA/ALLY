import "server-only";
import QRCode from "qrcode";

/** QR code en SVG (texte), couleur de la marque. */
export async function qrSvg(url: string, size = 240): Promise<string> {
  return QRCode.toString(url, { type: "svg", margin: 1, width: size, errorCorrectionLevel: "M", color: { dark: "#0b1b4a", light: "#ffffff" } });
}

function escapeXml(s: string): string {
  return s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);
}

/** Supports imprimables : « affiche » (A5 portrait) ou « carte » (format carte de visite). */
export async function printableQr(opts: {
  url: string; format: "affiche" | "carte"; appName: string; title: string; subtitle: string; cause: string | null;
  /** Phrase sous le QR code (par défaut : paiement d'un lien). */
  callToAction?: string;
  /** Ligne d'explication sous l'appel à l'action (affiche uniquement). */
  tagline?: string;
  /** Petite ligne en bas de l'affiche. */
  footnote?: string;
}): Promise<string> {
  const footnote = escapeXml(opts.footnote ?? "Paiement sécurisé · Carte, Apple Pay, Google Pay");
  const cta = escapeXml(opts.callToAction ?? "Scannez pour payer");
  const tagline = escapeXml(opts.tagline ?? "Une partie de votre achat est reversée à l’association");
  const qr = await QRCode.toString(opts.url, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#0b1b4a", light: "#ffffff" } });
  const inner = qr.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  const viewBox = /viewBox="([^"]+)"/.exec(qr)?.[1] ?? "0 0 33 33";
  const heart = "M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.7 3.8 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.4 0 5.6 3.2 4.4 6.6-1.7 4.8-9.2 9.4-9.2 9.4z";
  const t = escapeXml(opts.title), s = escapeXml(opts.subtitle), c = opts.cause ? escapeXml(opts.cause) : "", a = escapeXml(opts.appName);

  if (opts.format === "carte") {
    // 85 × 55 mm
    return `<svg xmlns="http://www.w3.org/2000/svg" width="85mm" height="55mm" viewBox="0 0 850 550" font-family="Plus Jakarta Sans, Arial, sans-serif">
  <rect width="850" height="550" rx="30" fill="#ffffff" stroke="#bcd0ff" stroke-width="4"/>
  <g transform="translate(40 40) scale(2.2)" fill="none" stroke="#1f4fe0" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${heart}"/></g>
  <text x="105" y="82" font-size="44" font-weight="800" fill="#1f4fe0">${a}</text>
  <text x="40" y="190" font-size="40" font-weight="800" fill="#0b1b4a">${t}</text>
  <text x="40" y="240" font-size="26" fill="#5b6890">${s}</text>
  ${c ? `<text x="40" y="300" font-size="26" font-weight="700" fill="#1f4fe0">♥ ${c}</text>` : ""}
  <text x="40" y="490" font-size="24" fill="#5b6890">${opts.callToAction ? cta : "Scannez pour payer et soutenir la cause"}</text>
  <svg x="520" y="190" width="290" height="290" viewBox="${viewBox}">${inner}</svg>
</svg>`;
  }
  // A5 portrait : 148 × 210 mm
  return `<svg xmlns="http://www.w3.org/2000/svg" width="148mm" height="210mm" viewBox="0 0 1480 2100" font-family="Plus Jakarta Sans, Arial, sans-serif">
  <rect width="1480" height="2100" fill="#ffffff"/>
  <rect width="1480" height="420" fill="#eef4ff"/>
  <g transform="translate(560 110) scale(5)" fill="none" stroke="#1f4fe0" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${heart}"/></g>
  <text x="700" y="250" font-size="110" font-weight="800" fill="#1f4fe0">${a}</text>
  <text x="740" y="560" text-anchor="middle" font-size="${Math.max(40, Math.min(80, Math.floor(2400 / Math.max(1, opts.title.length))))}" font-weight="800" fill="#0b1b4a">${t}</text>
  <text x="740" y="650" text-anchor="middle" font-size="48" fill="#5b6890">${s}</text>
  ${c ? `<text x="740" y="760" text-anchor="middle" font-size="54" font-weight="700" fill="#1f4fe0">♥ ${c}</text>` : ""}
  <rect x="340" y="840" width="800" height="800" rx="40" fill="#ffffff" stroke="#bcd0ff" stroke-width="6"/>
  <svg x="400" y="900" width="680" height="680" viewBox="${viewBox}">${inner}</svg>
  <text x="740" y="1760" text-anchor="middle" font-size="56" font-weight="700" fill="#0b1b4a">${cta}</text>
  <text x="740" y="1840" text-anchor="middle" font-size="44" fill="#5b6890">${tagline}</text>
  <text x="740" y="2010" text-anchor="middle" font-size="34" fill="#a3adc8">${footnote}</text>
</svg>`;
}

/** QR code seul en PNG (haute définition, pour un flyer, un site ou les réseaux sociaux). */
export async function qrPng(url: string, size = 1200): Promise<Uint8Array> {
  const buf = await QRCode.toBuffer(url, { type: "png", margin: 2, width: size, errorCorrectionLevel: "M", color: { dark: "#0b1b4a", light: "#ffffff" } });
  return new Uint8Array(buf);
}
