import "server-only";
import type { EmailContent } from "./templates";

/**
 * Envoi d'un e-mail par Resend, si RESEND_API_KEY et EMAIL_FROM sont configurés dans Vercel.
 * Sans configuration, renvoie false : l'appelant propose alors un envoi manuel (mailto).
 */
export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.EMAIL_FROM?.trim());
}

export async function sendEmail(to: string, content: EmailContent): Promise<boolean> {
  if (!emailConfigured()) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY!.trim()}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM!.trim(), to: [to], subject: content.subject, html: content.html, text: content.text }),
    });
    if (!res.ok) console.error("[email] Resend a refusé l'envoi :", res.status, (await res.text()).slice(0, 300));
    return res.ok;
  } catch (e) {
    console.error("[email] envoi impossible :", e instanceof Error ? e.message : e);
    return false;
  }
}
