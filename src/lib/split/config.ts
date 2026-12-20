/**
 * Règles de répartition modifiables.
 * Les valeurs marquées PROVISOIRE dépendent de points [Ouvert] du journal des décisions.
 */
export type ProfessionalType = "artist" | "merchant";

/** Comment la contribution du professionnel est financée. */
export type ContributionMode =
  /** Prélevée sur la part du professionnel : le client paie le prix affiché. */
  | "deducted_from_professional"
  /** Ajoutée au prix : le client paie prix + contribution. */
  | "added_to_price";

/** Qui supporte les frais Stripe. */
export type StripeFeeBearer = "professional" | "platform";

export interface SplitPolicy {
  /** Commission plateforme en bps, par type de professionnel. 300 = 3 %. */
  commissionBpsByType: Record<ProfessionalType, number>;
  contributionMode: ContributionMode;
  stripeFeeBearer: StripeFeeBearer;
}

export const DEFAULT_SPLIT_POLICY: SplitPolicy = {
  commissionBpsByType: {
    // [Décidé] 12 déc. 2026 : pas de commission, la plateforme est financée par la contribution
    // volontaire du client (modèle « pourboire »). Remplace la décision des 3 %.
    artist: 0,
    merchant: 0,
  },
  contributionMode: "deducted_from_professional", // [Décidé] 12 déc. 2026
  stripeFeeBearer: "platform", // [Décidé] 12 déc. 2026 : la plateforme paie les frais sur sa commission
};
