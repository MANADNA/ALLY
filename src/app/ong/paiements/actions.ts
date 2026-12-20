"use server";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/session";
import { getMyOrganization } from "@/lib/organizations/queries";
import { ensureExpressAccount, onboardingUrl } from "@/lib/stripe/connect";
import { stripeErrorDetail } from "@/lib/stripe/errors";

export async function startOrgOnboarding(): Promise<void> {
  const user = await requireRole("ngo_member");
  const org = await getMyOrganization(user.id);
  if (!org || org.status !== "validated") redirect("/ong/paiements");
  let url: string;
  try {
    const accountId = await ensureExpressAccount({ table: "organizations", id: org.id }, org.stripe_account_id, {
      email: user.email, businessName: org.name, nonProfit: true,
    });
    url = await onboardingUrl(accountId, "/ong/paiements");
  } catch (e) {
    const detail = stripeErrorDetail(e);
    console.error("[stripe] inscription ONG", detail);
    redirect(`/ong/paiements?erreur=1&detail=${encodeURIComponent(detail)}`);
  }
  redirect(url);
}
