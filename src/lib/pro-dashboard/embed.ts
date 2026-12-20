/**
 * Bouton de paiement à coller sur le site du professionnel (Wix, WordPress, Shopify, HTML…).
 * Un simple lien stylé : aucun script tiers, fonctionne partout, y compris dans les éditeurs qui bloquent le JavaScript.
 */

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

export type EmbedStyle = "plein" | "contour";

export function buildEmbedSnippet({ url, label, style = "plein" }: { url: string; label: string; style?: EmbedStyle }): string {
  if (!/^https?:\/\/[^\s"'<>]+$/.test(url)) throw new Error("Adresse du lien invalide");
  const colors = style === "plein"
    ? "background:#1f4fe0;color:#ffffff;border:2px solid #1f4fe0"
    : "background:#ffffff;color:#1f4fe0;border:2px solid #1f4fe0";
  const css = `display:inline-flex;align-items:center;gap:8px;padding:12px 22px;border-radius:14px;${colors};` +
    "font:600 16px/1.2 system-ui,-apple-system,'Segoe UI',sans-serif;text-decoration:none";
  return `<a href="${escapeHtml(url)}" target="_blank" rel="noopener" style="${css}">&#9829; ${escapeHtml(label)}</a>`;
}
