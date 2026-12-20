import { z } from "zod";
import { computeSplit, SplitError, type SplitBreakdown } from "@/lib/split";

/** Plafonds de sécurité (en centimes) : un don libre ou une contribution au-delà est refusé. */
export const MAX_FREE_DONATION_CENTS = 1_000_000; // 10 000 €
export const MAX_PLATFORM_TIP_CENTS = 10_000; // 100 €

const cents = (max: number) => z.coerce.number().int().min(0).max(max);

/** Ce que le navigateur envoie. Seuls des choix du client : jamais le prix ni la part de l'ONG. */
export const checkoutChoiceSchema = z.object({
  organizationId: z.string().uuid(),
  freeDonationCents: cents(MAX_FREE_DONATION_CENTS),
  platformTipCents: cents(MAX_PLATFORM_TIP_CENTS),
  donorEmail: z.union([z.literal(""), z.string().trim().email().max(200)]),
});
export type CheckoutChoice = z.infer<typeof checkoutChoiceSchema>;

/** Données de l'encaissement lues en base par le serveur. */
export interface CheckoutContext {
  professionalKind: "artist" | "merchant";
  title: string;
  priceCents: number;
  ngoShareBps: number;
  contributionCents: number;
  allowedOrganizations: { id: string; name: string }[];
}

export interface CheckoutLine { name: string; amountCents: number }

export type CheckoutPlan =
  | { ok: true; organization: { id: string; name: string }; split: SplitBreakdown; lines: CheckoutLine[] }
  | { ok: false; message: string };

/**
 * Prépare un paiement : vérifie les choix du client et recalcule la répartition à partir de la base.
 * Aucune donnée de montant venue du navigateur n'est utilisée, sauf le don libre et la contribution
 * facultative, qui sont bornés.
 */
export function planCheckout(ctx: CheckoutContext, choice: CheckoutChoice, appName: string): CheckoutPlan {
  const organization = ctx.allowedOrganizations.find((o) => o.id === choice.organizationId);
  if (!organization) return { ok: false, message: "Cette association ne peut pas être choisie pour ce paiement." };
  let split: SplitBreakdown;
  try {
    split = computeSplit({
      professionalType: ctx.professionalKind, priceCents: ctx.priceCents, ngoShareBps: ctx.ngoShareBps,
      professionalContributionCents: ctx.contributionCents, freeDonationCents: choice.freeDonationCents,
      platformTipCents: choice.platformTipCents,
    });
  } catch (e) {
    if (e instanceof SplitError) return { ok: false, message: "Ce paiement n’est pas valide. Contactez le vendeur." };
    throw e;
  }
  const lines: CheckoutLine[] = [{ name: ctx.title, amountCents: ctx.priceCents }];
  if (choice.freeDonationCents > 0) lines.push({ name: `Don à ${organization.name}`, amountCents: choice.freeDonationCents });
  if (choice.platformTipCents > 0) lines.push({ name: `Contribution volontaire à ${appName}`, amountCents: choice.platformTipCents });
  return { ok: true, organization, split, lines };
}

/** Colonne absente de la base (migration pas encore appliquée) : code PostgREST ou PostgreSQL. */
export function isMissingColumnError(code: string | undefined): boolean {
  return code === "PGRST204" || code === "42703";
}

/** Vrai si les réglages figés sont ceux que la base met par défaut (0 %, contribution prélevée, frais plateforme). */
export function settingsMatchDatabaseDefaults(s: { commission_bps: number; contribution_mode: string; stripe_fee_bearer: string }): boolean {
  return s.commission_bps === 0 && s.contribution_mode === "deducted_from_professional" && s.stripe_fee_bearer === "platform";
}
