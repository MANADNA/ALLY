/**
 * Cycle de vie d'une ONG (spécification §4.3) :
 * demande envoyée → en vérification → validée → suspendue → retirée.
 * Logique pure : la base applique les mêmes états (type organization_status).
 */
export const ORGANIZATION_STATUSES = ["submitted", "in_review", "validated", "suspended", "removed"] as const;
export type OrganizationStatus = (typeof ORGANIZATION_STATUSES)[number];

export const STATUS_LABELS: Record<OrganizationStatus, string> = {
  submitted: "Demande envoyée",
  in_review: "En vérification",
  validated: "Validée",
  suspended: "Suspendue",
  removed: "Retirée",
};

export const REVIEW_ACTIONS = ["start_review", "request_info", "validate", "reject", "suspend", "reinstate"] as const;
export type ReviewAction = (typeof REVIEW_ACTIONS)[number];

export const ACTION_LABELS: Record<ReviewAction, string> = {
  start_review: "Commencer la vérification",
  request_info: "Demander des compléments",
  validate: "Valider et attribuer le label",
  reject: "Refuser / retirer",
  suspend: "Suspendre",
  reinstate: "Rétablir",
};

const TRANSITIONS: Record<ReviewAction, { from: readonly OrganizationStatus[]; to: OrganizationStatus }> = {
  start_review: { from: ["submitted"], to: "in_review" },
  request_info: { from: ["submitted", "in_review"], to: "in_review" },
  validate: { from: ["in_review"], to: "validated" },
  reject: { from: ["submitted", "in_review", "validated", "suspended"], to: "removed" },
  suspend: { from: ["validated"], to: "suspended" },
  reinstate: { from: ["suspended"], to: "validated" },
};

/** Actions possibles depuis un état (pour afficher les bons boutons). */
export function availableActions(status: OrganizationStatus): ReviewAction[] {
  return REVIEW_ACTIONS.filter((a) => TRANSITIONS[a].from.includes(status));
}

export interface TransitionResult {
  next: OrganizationStatus;
  /** Une note expliquant la décision est obligatoire. */
  requiresNote: boolean;
  /** La validation donne le label et le rôle « membre d'ONG » au demandeur. */
  grantsLabel: boolean;
}

export class TransitionError extends Error {}

export function transition(status: OrganizationStatus, action: ReviewAction): TransitionResult {
  const t = TRANSITIONS[action];
  if (!t.from.includes(status)) {
    throw new TransitionError(`Action « ${ACTION_LABELS[action]} » impossible depuis l'état « ${STATUS_LABELS[status]} »`);
  }
  return {
    next: t.to,
    requiresNote: action === "request_info" || action === "reject" || action === "suspend",
    grantsLabel: action === "validate",
  };
}

/** Seules les ONG validées sont sélectionnables et visibles dans la bibliothèque publique. */
export function isSelectable(status: OrganizationStatus): boolean {
  return status === "validated";
}
