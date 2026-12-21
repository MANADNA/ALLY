"use server";
import { redirect } from "next/navigation";
import { APP_NAME } from "@/config/app";
import { requireRole } from "@/lib/auth/session";
import { getBaseUrl } from "@/lib/http/base-url";
import { stripeReturnPath } from "@/lib/onboarding/return-path";
import { getOrganizationForStripe } from "@/lib/organizations/queries";
import { ensureExpressAccount, onboardingUrl } from "@/lib/stripe/connect";
import { stripeErrorDetail } from "@/lib/stripe/errors";

/**
 * Ouvre l'inscription Stripe de l'association, pré-remplie : nom, adresse, SIREN, type « association »,
 * activité et site (sa fiche publique). Il ne reste à fournir que l'IBAN, la pièce d'identité du
 * représentant et l'acceptation des conditions.
 */
export async function startOrgOnboarding(form?: FormData): Promise<void> {
  const user = await requireRole("ngo_member");
  const back = stripeReturnPath(form?.get("retour"), "/ong/paiements");
  const org = await getOrganizationForStripe(user.id);
  if (!org || org.status !== "validated") redirect(back);
  let url: string;
  try {
    const base = await getBaseUrl();
    const address = org.address_line1 && org.postal_code && org.city
      ? { line1: org.address_line1, postalCode: org.postal_code, city: org.city } : null;
    const accountId = await ensureExpressAccount({ table: "organizations", id: org.id }, org.stripe_account_id, {
      email: org.contact_email || user.email, businessName: org.name, nonProfit: true,
      prefill: {
        company: { name: org.name, siren: org.siren, address },
        productDescription: `Association qui reçoit des dons via ${APP_NAME}, lors d’achats chez des artistes et commerçants.`,
        url: base.startsWith("https://") ? `${base}/associations/${org.slug}` : org.website,
        mcc: "8398", // organisations caritatives et sociales
      },
    });
    url = await onboardingUrl(accountId, back);
  } catch (e) {
    const detail = stripeErrorDetail(e);
    console.error("[stripe] inscription ONG", detail);
    redirect(`${back}?erreur=1&detail=${encodeURIComponent(detail)}`);
  }
  redirect(url);
}
