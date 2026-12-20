import { computeSplit, type SplitBreakdown } from "@/lib/split";
import type { ContributionMode, ProfessionalType, StripeFeeBearer } from "@/lib/split/config";

/** Tentative de paiement figée (table checkout_sessions), telle que lue en base. */
export interface FrozenCheckout {
  id: string;
  status: "open" | "completed" | "expired" | "failed";
  currency: string;
  price_cents: number;
  ngo_share_bps: number;
  professional_contribution_cents: number;
  free_donation_cents: number;
  platform_tip_cents: number;
  gross_cents: number;
  ngo_total_cents: number;
  professional_net_cents: number;
  commission_bps: number;
  contribution_mode: ContributionMode;
  stripe_fee_bearer: StripeFeeBearer;
}

export class PaymentMismatchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PaymentMismatchError";
  }
}

/**
 * Décomposition définitive d'un paiement confirmé : on reprend exactement ce que le client a accepté
 * (montants et réglages figés dans checkout_sessions) et on y ajoute les frais Stripe réels.
 * Rien n'est relu dans les réglages actuels. Toute incohérence bloque l'enregistrement.
 */
export function buildFinalSplit(checkout: FrozenCheckout, paid: { amountCents: number; currency: string; stripeFeeCents: number }): SplitBreakdown {
  if (paid.currency.toLowerCase() !== checkout.currency.toLowerCase()) {
    throw new PaymentMismatchError(`Devise reçue ${paid.currency}, attendue ${checkout.currency}`);
  }
  if (paid.amountCents !== checkout.gross_cents) {
    throw new PaymentMismatchError(`Montant payé ${paid.amountCents} centimes, attendu ${checkout.gross_cents}`);
  }
  // Le type de professionnel ne sert qu'à choisir la commission : on la fige telle qu'acceptée.
  const kind: ProfessionalType = "artist";
  const split = computeSplit(
    {
      professionalType: kind,
      priceCents: checkout.price_cents,
      ngoShareBps: checkout.ngo_share_bps,
      professionalContributionCents: checkout.professional_contribution_cents,
      freeDonationCents: checkout.free_donation_cents,
      platformTipCents: checkout.platform_tip_cents,
      stripeFeeCents: paid.stripeFeeCents,
    },
    {
      commissionBpsByType: { artist: checkout.commission_bps, merchant: checkout.commission_bps },
      contributionMode: checkout.contribution_mode,
      stripeFeeBearer: checkout.stripe_fee_bearer,
    },
  );
  if (split.grossCents !== checkout.gross_cents) throw new PaymentMismatchError("Total recalculé différent du total accepté");
  if (split.ngoTotalCents !== checkout.ngo_total_cents) throw new PaymentMismatchError("Part ONG recalculée différente de la part acceptée");
  // Quand la plateforme paie les frais, la part du pro ne dépend pas des frais : elle doit être identique.
  if (checkout.stripe_fee_bearer === "platform" && split.professionalNetCents !== checkout.professional_net_cents) {
    throw new PaymentMismatchError("Part du professionnel recalculée différente de la part acceptée");
  }
  return split;
}
