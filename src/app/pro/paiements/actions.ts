"use server";
import { redirect } from "next/navigation";
import { requireProfessional } from "@/lib/encashments/queries";
import { ensureExpressAccount, onboardingUrl } from "@/lib/stripe/connect";

export async function startProOnboarding(): Promise<void> {
  const { pro } = await requireProfessional();
  let url: string;
  try {
    const accountId = await ensureExpressAccount({ table: "professional_profiles", id: pro.id }, pro.stripe_account_id, {
      businessName: pro.legal_name || pro.public_name, nonProfit: false,
    });
    url = await onboardingUrl(accountId, "/pro/paiements");
  } catch (e) {
    console.error("[stripe] inscription pro", e instanceof Error ? e.message : e);
    redirect("/pro/paiements?erreur=1");
  }
  redirect(url);
}
