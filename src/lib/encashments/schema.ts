import { z } from "zod";
import { MoneyParseError, parseEurosToCents, parsePercentToBps } from "@/lib/money/parse";

const uuid = z.uuid("Identifiant invalide");

const euros = (label: string) =>
  z.string().transform((v, ctx) => {
    try {
      return parseEurosToCents(v);
    } catch (e) {
      ctx.addIssue({ code: "custom", message: e instanceof MoneyParseError ? `${label} : ${e.message}` : `${label} invalide` });
      return z.NEVER;
    }
  });

const percent = z.string().transform((v, ctx) => {
  try {
    return parsePercentToBps(v);
  } catch (e) {
    ctx.addIssue({ code: "custom", message: e instanceof MoneyParseError ? e.message : "Pourcentage invalide" });
    return z.NEVER;
  }
});

/** Création / modification d'un encaissement (spec §3.1). Validé côté serveur. */
export const encashmentSchema = z
  .object({
    kind: z.enum(["product", "free_amount"]),
    title: z.string().trim().min(2, "Titre trop court").max(120),
    description: z.string().trim().max(2000),
    price: z.string(),
    organizationId: uuid,
    ngoShareBps: percent,
    contributionCents: euros("Contribution"),
    cause: z.string().trim().max(120),
    message: z.string().trim().max(500),
    allowCustomerChoice: z.boolean(),
    suggestedOrganizationIds: z.array(uuid).max(5, "5 associations suggérées au maximum"),
  })
  .transform((d, ctx) => {
    let priceCents: number | null = null;
    if (d.kind === "product") {
      try {
        priceCents = parseEurosToCents(d.price);
      } catch {
        ctx.addIssue({ code: "custom", path: ["price"], message: "Indiquez un prix valide" });
        return z.NEVER;
      }
      if (priceCents <= 0) {
        ctx.addIssue({ code: "custom", path: ["price"], message: "Le prix doit être supérieur à 0" });
        return z.NEVER;
      }
    }
    const { price: _price, ...rest } = d;
    void _price;
    return { ...rest, priceCents, suggestedOrganizationIds: [...new Set(d.suggestedOrganizationIds)] };
  });

export type EncashmentInput = z.output<typeof encashmentSchema>;

export function parseEncashmentForm(form: FormData) {
  return encashmentSchema.safeParse({
    kind: form.get("kind") ?? "product",
    title: form.get("title") ?? "",
    description: form.get("description") ?? "",
    price: String(form.get("price") ?? ""),
    organizationId: form.get("organizationId") ?? "",
    ngoShareBps: String(form.get("ngoShare") ?? "0"),
    contributionCents: String(form.get("contribution") || "0"),
    cause: form.get("cause") ?? "",
    message: form.get("message") ?? "",
    allowCustomerChoice: form.get("allowCustomerChoice") === "on",
    suggestedOrganizationIds: form.getAll("suggestedOrganizationIds").map(String).filter(Boolean),
  });
}

/** Montant saisi en magasin pour un encaissement libre. */
export const amountSchema = euros("Montant").refine((c) => c > 0, "Le montant doit être supérieur à 0");

/** Boutons de don rapide (visuels validés) : petits montants en magasin, plus grands en ligne. */
export function donationPresetsCents(kind: "product" | "free_amount"): number[] {
  return kind === "free_amount" ? [100, 200, 300] : [500, 1000, 2000];
}

export const ENCASHMENT_STATUS_LABELS = { active: "Actif", paused: "En pause", archived: "Archivé" } as const;
export type EncashmentStatus = keyof typeof ENCASHMENT_STATUS_LABELS;
