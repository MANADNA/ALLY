import "server-only";
import type { SessionUser } from "@/lib/auth/session";
import { getProfessionalByUser, type ProfessionalProfile } from "@/lib/encashments/queries";
import { getMyOrganization, type MyOrganization } from "@/lib/organizations/queries";
import { refreshConnectStatus } from "@/lib/stripe/connect";
import { canReceiveTransfers, type ConnectStatus } from "@/lib/stripe/mode";
import { stripeConfigured } from "@/lib/stripe/server";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { isOnboardingPath, type OnboardingPath, type OnboardingState } from "./steps";

/** Choix « Je suis… » gardé dans les métadonnées du compte (aucune table nécessaire). */
export async function getChosenPath(): Promise<OnboardingPath | null> {
  const { data } = await (await createSupabaseServerClient()).auth.getUser();
  const v = data.user?.user_metadata?.parcours;
  return isOnboardingPath(v) ? v : null;
}

type StripeOwner = { stripe_account_id: string | null; stripe_details_submitted: boolean; stripe_payouts_enabled: boolean; stripe_transfers_active: boolean };

/** État Stripe à jour : relu chez Stripe tant que l'inscription n'est pas terminée. */
export async function freshConnectStatus(table: "professional_profiles" | "organizations", owner: StripeOwner & { id: string }): Promise<ConnectStatus> {
  const stored = { detailsSubmitted: owner.stripe_details_submitted, payoutsEnabled: owner.stripe_payouts_enabled, transfersActive: owner.stripe_transfers_active };
  if (canReceiveTransfers(stored) || !owner.stripe_account_id || !stripeConfigured()) return stored;
  return (await refreshConnectStatus({ table, id: owner.id }, owner.stripe_account_id).catch(() => null)) ?? stored;
}

export async function hasPaymentLink(proId: string): Promise<boolean> {
  const { count } = await createSupabaseAdminClient().from("encashments")
    .select("id", { count: "exact", head: true }).eq("professional_id", proId);
  return (count ?? 0) > 0;
}

export interface LoadedOnboarding {
  state: OnboardingState;
  pro: ProfessionalProfile | null;
  org: MyOrganization | null;
}

export async function loadOnboarding(user: SessionUser, { fresh = false } = {}): Promise<LoadedOnboarding> {
  const [chosen, pro, org] = await Promise.all([getChosenPath(), getProfessionalByUser(user.id), getMyOrganization(user.id)]);
  const proStatus = pro ? (fresh ? await freshConnectStatus("professional_profiles", pro) : statusOf(pro)) : null;
  const orgStatus = org ? (fresh ? await freshConnectStatus("organizations", org) : statusOf(org)) : null;
  return {
    pro, org,
    state: {
      isAdmin: user.roles.includes("admin"),
      chosen,
      pro: pro && proStatus ? { stripeReady: canReceiveTransfers(proStatus), hasLink: await hasPaymentLink(pro.id) } : null,
      org: org && orgStatus ? { status: org.status, stripeReady: canReceiveTransfers(orgStatus) } : null,
    },
  };
}

function statusOf(o: StripeOwner): ConnectStatus {
  return { detailsSubmitted: o.stripe_details_submitted, payoutsEnabled: o.stripe_payouts_enabled, transfersActive: o.stripe_transfers_active };
}
