"use server";
import { redirect } from "next/navigation";
import { APP_NAME } from "@/config/app";
import { getSessionUser } from "@/lib/auth/session";
import { requireProfessional } from "@/lib/encashments/queries";
import { stripeReturnPath } from "@/lib/onboarding/return-path";
import { ensureExpressAccount, onboardingUrl } from "@/lib/stripe/connect";
import { stripeErrorDetail } from "@/lib/stripe/errors";

/** Ouvre l'inscription Stripe du pro, pré-remplie avec ce que nous savons déjà. */
export async function startProOnboarding(form?: FormData): Promise<void> {
  const { pro } = await requireProfessional();
  const back = stripeReturnPath(form?.get("retour"), "/pro/paiements");
  const email = (await getSessionUser())?.email ?? null;
  let url: string;
  try {
    const accountId = await ensureExpressAccount({ table: "professional_profiles", id: pro.id }, pro.stripe_account_id, {
      email, businessName: pro.legal_name || pro.public_name, nonProfit: false,
      prefill: {
        productDescription: pro.kind === "artist"
          ? `Vente d’œuvres et de créations, encaissée via ${APP_NAME} avec un don à une association.`
          : `Vente de produits et prestations, encaissée via ${APP_NAME} avec un don à une association.`,
      },
    });
    url = await onboardingUrl(accountId, back);
  } catch (e) {
    const detail = stripeErrorDetail(e);
    console.error("[stripe] inscription pro", detail);
    redirect(`${back}?erreur=1&detail=${encodeURIComponent(detail)}`);
  }
  redirect(url);
}
