import "server-only";
import { APP_NAME } from "@/config/app";
import { getBaseUrl } from "@/lib/http/base-url";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { sendEmail } from "./send";
import { mailtoLink, validationEmail } from "./templates";

export type InviteResult =
  | { status: "sent"; email: string }
  | { status: "manual"; email: string; mailto: string }
  | { status: "none" };

const NEXT = "/bienvenue/association";

/**
 * Association validée : e-mail avec un seul bouton qui connecte la personne et l'amène à l'activation
 * des dons. Sans service d'envoi configuré, prépare un e-mail que l'administrateur envoie en un clic.
 */
export async function inviteValidatedOrganization(orgId: string): Promise<InviteResult> {
  const db = createSupabaseAdminClient();
  const { data: org } = await db.from("organizations").select("name, submitted_by").eq("id", orgId).maybeSingle();
  if (!org?.submitted_by) return { status: "none" };
  const { data: profile } = await db.from("profiles").select("email").eq("id", org.submitted_by).maybeSingle();
  const email = profile?.email as string | undefined;
  if (!email) return { status: "none" };

  const base = await getBaseUrl();
  const fallbackUrl = `${base}/connexion?suite=${encodeURIComponent(NEXT)}`;
  let buttonUrl = fallbackUrl;
  // Lien de connexion direct (valable le temps fixé dans Supabase), sans envoi par Supabase.
  const { data: link, error } = await db.auth.admin.generateLink({ type: "magiclink", email });
  const hashed = link?.properties?.hashed_token;
  if (hashed) buttonUrl = `${base}/auth/callback?token_hash=${encodeURIComponent(hashed)}&type=magiclink&suite=${encodeURIComponent(NEXT)}`;
  else if (error) console.error("[invitation] lien de connexion non créé :", error.status, error.code);

  const content = validationEmail({ appName: APP_NAME, orgName: org.name as string, buttonUrl, fallbackUrl });
  if (await sendEmail(email, content)) return { status: "sent", email };
  // Envoi manuel : le lien de connexion direct expire, on met le lien permanent.
  return { status: "manual", email, mailto: mailtoLink(email, validationEmail({ appName: APP_NAME, orgName: org.name as string, buttonUrl: fallbackUrl, fallbackUrl })) };
}
