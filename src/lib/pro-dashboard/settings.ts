import { z } from "zod";
import { MoneyParseError, parseEurosToCents, parsePercentToBps } from "@/lib/money/parse";

/** Paramètres du profil professionnel (validés côté serveur). */
export const profileSchema = z.object({
  publicName: z.string().trim().min(2, "Nom trop court").max(80, "80 caractères au maximum"),
  legalName: z.string().trim().max(120, "120 caractères au maximum"),
  siret: z.string().trim().transform((v) => v.replace(/\s/g, ""))
    .refine((v) => v === "" || /^\d{14}$/.test(v), "Le SIRET compte 14 chiffres"),
  shopAddressLine1: z.string().trim().max(120, "120 caractères au maximum").default(""),
  shopPostalCode: z.string().trim().max(10, "10 caractères au maximum")
    .refine((v) => v === "" || /^[0-9A-Za-z -]{3,10}$/.test(v), "Code postal invalide").default(""),
  shopCity: z.string().trim().max(80, "80 caractères au maximum").default(""),
});

/** Engagement par défaut : pré-rempli à chaque nouveau lien de paiement. */
export const commitmentSchema = z.object({
  organizationId: z.union([z.literal(""), z.uuid("Association invalide")]),
  ngoShareBps: z.string().transform((v, ctx) => {
    try { return parsePercentToBps(v || "0"); } catch (e) {
      ctx.addIssue({ code: "custom", message: e instanceof MoneyParseError ? e.message : "Pourcentage invalide" });
      return z.NEVER;
    }
  }),
  contributionCents: z.string().transform((v, ctx) => {
    try { return parseEurosToCents(v || "0"); } catch (e) {
      ctx.addIssue({ code: "custom", message: e instanceof MoneyParseError ? e.message : "Montant invalide" });
      return z.NEVER;
    }
  }),
  causeMessage: z.string().trim().max(120, "120 caractères au maximum"),
});
