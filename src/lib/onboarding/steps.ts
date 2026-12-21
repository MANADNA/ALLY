import type { OrganizationStatus } from "@/lib/organizations/status";

/**
 * Parcours d'inscription guidé. Logique pure, testée sans base de données.
 * Après la connexion, chaque compte arrive sur /bienvenue, qui l'envoie à la bonne étape.
 */
export const PATHS = ["pro", "association", "particulier"] as const;
export type OnboardingPath = (typeof PATHS)[number];

export function isOnboardingPath(v: unknown): v is OnboardingPath {
  return typeof v === "string" && (PATHS as readonly string[]).includes(v);
}

export interface OnboardingState {
  isAdmin: boolean;
  /** Choix fait sur la page « Bienvenue » (gardé dans le compte). */
  chosen: OnboardingPath | null;
  pro: { stripeReady: boolean; hasLink: boolean } | null;
  org: { status: OrganizationStatus; stripeReady: boolean } | null;
}

/** Étapes du pro : 1 profil, 2 paiements Stripe, 3 premier lien. */
export type ProStep = "profile" | "payments" | "first_link" | "done";

export function proStep(pro: OnboardingState["pro"]): ProStep {
  if (!pro) return "profile";
  if (!pro.stripeReady) return "payments";
  if (!pro.hasLink) return "first_link";
  return "done";
}

/** Étapes de l'association : 1 demande, 2 validation par l'équipe, 3 activation des dons (Stripe). */
export type OrgStep = "application" | "review" | "refused" | "payments" | "done";

export function orgStep(org: OnboardingState["org"]): OrgStep {
  if (!org) return "application";
  if (org.status === "submitted" || org.status === "in_review") return "review";
  if (org.status === "removed" || org.status === "suspended") return "refused";
  if (!org.stripeReady) return "payments";
  return "done";
}

/** Page où envoyer le compte après connexion, ou null pour afficher le choix « Je suis… ». */
export function nextDestination(s: OnboardingState): string | null {
  if (s.isAdmin) return "/admin";
  if (s.pro) return proStep(s.pro) === "done" ? "/pro" : "/bienvenue/pro";
  if (s.org) return orgStep(s.org) === "done" ? "/ong" : "/bienvenue/association";
  if (s.chosen === "particulier") return "/mon-espace";
  if (s.chosen === "pro") return "/bienvenue/pro";
  if (s.chosen === "association") return "/bienvenue/association";
  return null;
}
