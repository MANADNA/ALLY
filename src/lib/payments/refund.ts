/**
 * Répartition d'un remboursement (décision du 12 déc. 2026) :
 * - l'ONG garde toujours ce qu'elle a reçu ;
 * - la plateforme rend la contribution volontaire du client (et seulement elle) ;
 * - tout le reste est à la charge du professionnel : repris sur son virement s'il est parti,
 *   retenu s'il n'est pas encore parti, et dû à la plateforme pour ce qui ne peut pas être repris
 *   (par exemple la part ONG, déjà versée à l'association).
 * Les frais Stripe ne sont pas rendus par Stripe : ils restent à la charge de la plateforme.
 * Montants en centimes entiers.
 */
export interface RefundContext {
  grossCents: number;
  platformTipCents: number;
  /** Déjà remboursé au client avant ce remboursement. */
  refundedBeforeCents: number;
  /** Virement du pro : état et montants. null s'il n'y en a pas (part nulle). */
  professionalPayout: null | {
    sent: boolean;
    amountCents: number;
    reversedCents: number;
  };
}

export interface RefundPlan {
  amountCents: number;
  platformCents: number;
  professionalCents: number;
  /** À reprendre sur le virement déjà envoyé au pro (annulation de virement Stripe). */
  reverseCents: number;
  /** À retenir sur le virement pas encore parti. */
  withholdCents: number;
  /** Ce que le pro doit encore à la plateforme. */
  professionalDebtCents: number;
}

export class RefundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RefundError";
  }
}

function int(name: string, v: number) {
  if (!Number.isSafeInteger(v) || v < 0) throw new RefundError(`${name} doit être un entier positif (reçu : ${v})`);
}

export function planRefund(ctx: RefundContext, amountCents: number): RefundPlan {
  int("amountCents", amountCents);
  int("grossCents", ctx.grossCents);
  int("platformTipCents", ctx.platformTipCents);
  int("refundedBeforeCents", ctx.refundedBeforeCents);
  if (amountCents === 0) throw new RefundError("Remboursement nul");
  if (ctx.refundedBeforeCents + amountCents > ctx.grossCents) {
    throw new RefundError("Le total remboursé dépasserait le montant payé");
  }
  // La part « pro » du cumul remboursé est plafonnée à (total − contribution) ; au-delà, c'est la contribution.
  const proCap = ctx.grossCents - ctx.platformTipCents;
  const proBefore = Math.min(ctx.refundedBeforeCents, proCap);
  const proAfter = Math.min(ctx.refundedBeforeCents + amountCents, proCap);
  const professionalCents = proAfter - proBefore;
  const platformCents = amountCents - professionalCents;

  let reverseCents = 0;
  let withholdCents = 0;
  const p = ctx.professionalPayout;
  if (p && professionalCents > 0) {
    int("payout.amountCents", p.amountCents);
    int("payout.reversedCents", p.reversedCents);
    if (p.sent) reverseCents = Math.min(professionalCents, p.amountCents - p.reversedCents);
    else withholdCents = Math.min(professionalCents, p.amountCents);
  }
  const professionalDebtCents = professionalCents - reverseCents - withholdCents;
  return { amountCents, platformCents, professionalCents, reverseCents, withholdCents, professionalDebtCents };
}
