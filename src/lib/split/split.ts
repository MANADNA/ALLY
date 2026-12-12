import { BPS_100_PERCENT } from "../../config/app";
import { DEFAULT_SPLIT_POLICY, type ProfessionalType, type SplitPolicy } from "./config";

/**
 * Cœur du produit : décomposition d'une transaction.
 *
 * Règles :
 * - Tous les montants sont des entiers en centimes. Aucun float n'est stocké.
 * - Les pourcentages sont en points de base (bps) entiers : 3000 = 30 %.
 * - Arrondi « au demi supérieur » sur la commission et la part ONG ;
 *   le professionnel reçoit le reste, donc la somme tombe toujours juste au centime.
 * - Le résultat est une photographie à stocker telle quelle dans la transaction :
 *   on ne recalcule jamais une transaction passée avec les réglages actuels.
 */

export interface SplitInput {
  professionalType: ProfessionalType;
  /** Prix fixé par le professionnel (côté serveur), en centimes. */
  priceCents: number;
  /** Part de l'ONG fixée par le professionnel, en bps sur le prix. */
  ngoShareBps: number;
  /** Don libre ajouté par le client, 100 % pour l'ONG. */
  freeDonationCents?: number;
  /** Contribution fixe du professionnel, reversée à l'ONG. */
  professionalContributionCents?: number;
  /** Contribution volontaire du client à la plateforme (facultative, jamais pré-remplie). */
  platformTipCents?: number;
  /** Frais Stripe réels (balance transaction). 0 si pas encore connus. */
  stripeFeeCents?: number;
}

export interface SplitBreakdown {
  /** Montant total débité au client. */
  grossCents: number;
  priceCents: number;
  /** Copies des taux appliqués au moment du paiement. */
  commissionBps: number;
  ngoShareBps: number;
  contributionMode: SplitPolicy["contributionMode"];
  stripeFeeBearer: SplitPolicy["stripeFeeBearer"];
  commissionCents: number;
  ngoShareCents: number;
  freeDonationCents: number;
  professionalContributionCents: number;
  /** Total versé à l'ONG = part + don libre + contribution. */
  ngoTotalCents: number;
  /** Contribution volontaire du client à la plateforme. */
  platformTipCents: number;
  stripeFeeCents: number;
  professionalNetCents: number;
  /** Commission + contribution volontaire − frais éventuels. Peut être négatif si la plateforme paie les frais. */
  platformNetCents: number;
}

export class SplitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SplitError";
  }
}

function assertCents(name: string, value: number): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new SplitError(`${name} doit être un entier positif ou nul en centimes (reçu : ${value})`);
  }
}

function assertBps(name: string, value: number): void {
  if (!Number.isSafeInteger(value) || value < 0 || value > BPS_100_PERCENT) {
    throw new SplitError(`${name} doit être un entier entre 0 et ${BPS_100_PERCENT} bps (reçu : ${value})`);
  }
}

/** Applique un taux en bps à un montant en centimes, arrondi au demi supérieur, sans float. */
export function applyBps(amountCents: number, bps: number): number {
  assertCents("amountCents", amountCents);
  assertBps("bps", bps);
  // Entiers uniquement : (a * bps + 5000) / 10000 en division entière.
  const product = BigInt(amountCents) * BigInt(bps);
  return Number((product + BigInt(BPS_100_PERCENT / 2)) / BigInt(BPS_100_PERCENT));
}

export function computeSplit(input: SplitInput, policy: SplitPolicy = DEFAULT_SPLIT_POLICY): SplitBreakdown {
  const freeDonationCents = input.freeDonationCents ?? 0;
  const professionalContributionCents = input.professionalContributionCents ?? 0;
  const stripeFeeCents = input.stripeFeeCents ?? 0;
  const platformTipCents = input.platformTipCents ?? 0;

  assertCents("priceCents", input.priceCents);
  if (input.priceCents === 0) throw new SplitError("Le prix doit être supérieur à 0");
  assertBps("ngoShareBps", input.ngoShareBps);
  assertCents("freeDonationCents", freeDonationCents);
  assertCents("professionalContributionCents", professionalContributionCents);
  assertCents("stripeFeeCents", stripeFeeCents);
  assertCents("platformTipCents", platformTipCents);

  const commissionBps = policy.commissionBpsByType[input.professionalType];
  if (commissionBps === undefined) throw new SplitError(`Type de professionnel inconnu : ${input.professionalType}`);
  assertBps("commissionBps", commissionBps);

  const commissionCents = applyBps(input.priceCents, commissionBps);
  const ngoShareCents = applyBps(input.priceCents, input.ngoShareBps);
  const ngoTotalCents = ngoShareCents + freeDonationCents + professionalContributionCents;

  const contributionAddedToPrice = policy.contributionMode === "added_to_price";
  const grossCents =
    input.priceCents +
    freeDonationCents +
    platformTipCents +
    (contributionAddedToPrice ? professionalContributionCents : 0);

  const proFee = policy.stripeFeeBearer === "professional" ? stripeFeeCents : 0;
  const platformFee = policy.stripeFeeBearer === "platform" ? stripeFeeCents : 0;

  const professionalNetCents =
    input.priceCents -
    ngoShareCents -
    commissionCents -
    (contributionAddedToPrice ? 0 : professionalContributionCents) -
    proFee;

  if (professionalNetCents < 0) {
    throw new SplitError(
      `Répartition impossible : la part du professionnel serait négative (${professionalNetCents} centimes). ` +
        "Réduire le pourcentage ONG ou la contribution.",
    );
  }

  const platformNetCents = commissionCents + platformTipCents - platformFee;

  const breakdown: SplitBreakdown = {
    grossCents,
    priceCents: input.priceCents,
    commissionBps,
    ngoShareBps: input.ngoShareBps,
    contributionMode: policy.contributionMode,
    stripeFeeBearer: policy.stripeFeeBearer,
    commissionCents,
    ngoShareCents,
    freeDonationCents,
    professionalContributionCents,
    ngoTotalCents,
    platformTipCents,
    stripeFeeCents,
    professionalNetCents,
    platformNetCents,
  };

  // Invariant : chaque centime payé par le client est attribué une et une seule fois.
  const allocated = ngoTotalCents + professionalNetCents + platformNetCents + stripeFeeCents;
  if (allocated !== grossCents) {
    throw new SplitError(`Invariant violé : ${allocated} attribués pour ${grossCents} encaissés`);
  }

  return breakdown;
}

/** Formatage d'affichage uniquement (jamais pour des calculs). */
export function formatEuros(cents: number): string {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(cents / 100);
}
