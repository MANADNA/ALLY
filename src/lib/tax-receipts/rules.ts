/**
 * Reçus fiscaux émis au nom des associations : règles pures, testées sans base de données.
 * Règle (provisoire, voir docs/DECISIONS.md) : seul le DON LIBRE du client à une association
 * habilitée, qui a mandaté la plateforme et dont l'habilitation a été vérifiée, donne un reçu.
 * La part donnée par le vendeur (mécénat d'entreprise) ne donne rien ici.
 */
import { z } from "zod";

/** Qualité de l'organisme, reprise des cases du Cerfa 11580 (les plus courantes). */
export const ORG_KINDS = {
  interet_general: "Œuvre ou organisme d’intérêt général",
  utilite_publique: "Association ou fondation reconnue d’utilité publique",
  aide_personnes: "Association fournissant gratuitement une aide alimentaire ou des soins médicaux à des personnes en difficulté ou favorisant leur logement",
  cultuelle: "Association cultuelle ou de bienfaisance",
  autre: "Autre organisme",
} as const;
export type OrgKind = keyof typeof ORG_KINDS;
export const ORG_KIND_KEYS = Object.keys(ORG_KINDS) as OrgKind[];

/** Qualités pour lesquelles le Cerfa demande une précision (date du décret, nature de l'organisme). */
export const KIND_NEEDS_DETAIL: ReadonlySet<OrgKind> = new Set<OrgKind>(["utilite_publique", "autre"]);

export interface IssuingState {
  tax_receipt_status: "eligible" | "not_eligible" | "unknown";
  tax_receipt_mandate_at: string | null;
}

export type ActivationState = "off" | "pending" | "active" | "refused";

/** Où en est l'association : pas demandé, en attente de vérification, actif, refusé. */
export function activationState(o: IssuingState): ActivationState {
  if (!o.tax_receipt_mandate_at) return "off";
  if (o.tax_receipt_status === "eligible") return "active";
  if (o.tax_receipt_status === "not_eligible") return "refused";
  return "pending";
}

export function issuesReceipts(o: IssuingState): boolean {
  return activationState(o) === "active";
}

export interface ReceiptCandidate {
  source: "transaction" | "checkout";
  status: string;
  freeDonationCents: number;
}

export type ReceiptAvailability = "none" | "ask_association" | "after_confirmation" | "available";

/**
 * Ce que le donateur peut obtenir pour un paiement :
 * - none : pas de don libre, association non habilitée, ou paiement remboursé/contesté ;
 * - ask_association : habilitée mais sans mandat donné à la plateforme (le reçu se demande à l'association) ;
 * - after_confirmation : paiement pas encore confirmé définitivement ;
 * - available : le reçu peut être émis tout de suite.
 */
export function receiptAvailability(c: ReceiptCandidate, org: IssuingState | null): ReceiptAvailability {
  if (!org || c.freeDonationCents <= 0 || org.tax_receipt_status !== "eligible") return "none";
  if (!["confirmed", "succeeded", "partially_refunded"].includes(c.status)) return "none";
  if (!issuesReceipts(org)) return "ask_association";
  return c.source === "transaction" && c.status !== "confirmed" ? "available" : "after_confirmation";
}

const text = (max: number, msg: string) => z.string().trim().min(1, msg).max(max, `${max} caractères maximum.`);

/** Ce que l'association remplit pour activer les reçus (court). */
export const mandateSchema = z.object({
  declare: z.literal("on", { error: "Cochez la case pour confirmer." }),
  orgKind: z.enum(ORG_KIND_KEYS as [OrgKind, ...OrgKind[]], { error: "Choisissez la qualité de l’association." }),
  orgKindDetail: z.string().trim().max(200, "200 caractères maximum."),
  object: text(300, "Indiquez l’objet de l’association en une phrase."),
  signatoryName: text(120, "Indiquez le nom du signataire."),
  signatoryTitle: text(120, "Indiquez sa fonction (ex. président·e)."),
}).superRefine((d, ctx) => {
  if (KIND_NEEDS_DETAIL.has(d.orgKind) && !d.orgKindDetail) {
    ctx.addIssue({ code: "custom", path: ["orgKindDetail"],
      message: d.orgKind === "utilite_publique" ? "Indiquez la date du décret de reconnaissance." : "Précisez la nature de l’organisme." });
  }
});

/** Ce que le donateur donne pour son reçu (seulement s'il en veut un). */
export const donorSchema = z.object({
  donorName: z.string().trim().min(2, "Indiquez vos nom et prénom.").max(200),
  addressLine1: z.string().trim().min(3, "Indiquez votre adresse.").max(200),
  postalCode: z.string().trim().min(2, "Code postal ?").max(12),
  city: z.string().trim().min(1, "Ville ?").max(100),
  country: z.string().trim().max(60),
});

/** Document justificatif : PDF ou image, 4 Mo maximum. */
export const DOCUMENT_TYPES = ["application/pdf", "image/jpeg", "image/png"] as const;
export const MAX_DOCUMENT_BYTES = 4 * 1024 * 1024;

export function checkDocument(file: { type: string; size: number }): { ok: true } | { ok: false; message: string } {
  if (!(DOCUMENT_TYPES as readonly string[]).includes(file.type)) return { ok: false, message: "Format accepté : PDF, JPG ou PNG." };
  if (file.size > MAX_DOCUMENT_BYTES) return { ok: false, message: "Document trop lourd (4 Mo maximum)." };
  return { ok: true };
}
