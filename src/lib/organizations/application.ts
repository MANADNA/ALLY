import { z } from "zod";

/** Formulaire de demande d'inscription d'une ONG. Validé côté serveur. */
export const organizationApplicationSchema = z
  .object({
    name: z.string().trim().min(2, "Nom trop court").max(120),
    description: z.string().trim().min(30, "Décrivez l’association en quelques phrases (30 caractères minimum)").max(2000),
    website: z
      .string()
      .trim()
      .transform((v) => (v === "" ? undefined : /^https?:\/\//i.test(v) ? v : `https://${v}`))
      .pipe(z.url("Adresse de site invalide").optional()),
    siren: z
      .string()
      .trim()
      .transform((v) => v.replace(/\s/g, ""))
      .refine((v) => v === "" || /^\d{9}$/.test(v), "Le SIREN compte 9 chiffres"),
    rna: z
      .string()
      .trim()
      .toUpperCase()
      .refine((v) => v === "" || /^W\d{9}$/.test(v), "Le numéro RNA commence par W suivi de 9 chiffres"),
    contactEmail: z.email("Email de contact invalide"),
    categoryIds: z.array(z.coerce.number().int().positive()).min(1, "Choisissez au moins une rubrique").max(3, "3 rubriques au maximum"),
    primaryCategoryId: z.coerce.number().int().positive(),
    claimsTaxReceipts: z.boolean(),
  })
  .refine((d) => d.siren !== "" || d.rna !== "", { message: "Indiquez le SIREN ou le numéro RNA", path: ["siren"] })
  .refine((d) => d.categoryIds.includes(d.primaryCategoryId), {
    message: "La rubrique principale doit faire partie des rubriques choisies",
    path: ["primaryCategoryId"],
  });

export type OrganizationApplication = z.infer<typeof organizationApplicationSchema>;

/** Lit le formulaire HTML (cases à cocher multiples comprises). */
export function parseApplicationForm(form: FormData) {
  return organizationApplicationSchema.safeParse({
    name: form.get("name") ?? "",
    description: form.get("description") ?? "",
    website: form.get("website") ?? "",
    siren: form.get("siren") ?? "",
    rna: form.get("rna") ?? "",
    contactEmail: form.get("contactEmail") ?? "",
    categoryIds: form.getAll("categoryIds"),
    primaryCategoryId: form.get("primaryCategoryId") ?? "",
    claimsTaxReceipts: form.get("claimsTaxReceipts") === "on",
  });
}

/** Identifiant lisible pour l'adresse de la fiche : « Ocean Care ! » → « ocean-care ». */
export function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " et ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "") || "association";
}
