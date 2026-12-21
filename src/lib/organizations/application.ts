import { z } from "zod";
import { videoEmbedUrl } from "./media";

/**
 * Numéro officiel saisi dans une seule case : SIREN (9 chiffres), SIRET (14 chiffres, on garde le SIREN)
 * ou numéro RNA (W + 9 chiffres). Renvoie null si le format n'est pas reconnu.
 */
export function parseOfficialNumber(raw: string): { siren: string; rna: string } | null {
  const v = raw.replace(/[\s.-]/g, "").toUpperCase();
  if (/^\d{9}$/.test(v)) return { siren: v, rna: "" };
  if (/^\d{14}$/.test(v)) return { siren: v.slice(0, 9), rna: "" };
  if (/^W\d{9}$/.test(v)) return { siren: "", rna: v };
  return null;
}

const optionalText = (max: number) => z.string().trim().max(max);

/** Formulaire court d'inscription d'une association. Validé côté serveur. */
export const organizationApplicationSchema = z
  .object({
    name: z.string().trim().min(2, "Nom trop court").max(120),
    officialNumber: z.string().trim().min(1, "Indiquez le SIREN ou le numéro RNA"),
    addressLine1: z.string().trim().min(3, "Indiquez l’adresse").max(200),
    postalCode: z.string().trim().regex(/^\d{5}$/, "Code postal à 5 chiffres"),
    city: z.string().trim().min(2, "Indiquez la ville").max(100),
    description: z.string().trim().min(30, "Présentez l’association en quelques phrases (30 caractères minimum)").max(2000),
    contactEmail: z.email("Email de contact invalide"),
    categoryId: z.coerce.number({ message: "Choisissez une rubrique" }).int().positive("Choisissez une rubrique"),
    website: z
      .string()
      .trim()
      .transform((v) => (v === "" ? undefined : /^https?:\/\//i.test(v) ? v : `https://${v}`))
      .pipe(z.url("Adresse de site invalide").optional()),
    videoUrl: optionalText(300).refine((v) => v === "" || videoEmbedUrl(v) !== null, "Collez un lien YouTube ou Vimeo"),
    claimsTaxReceipts: z.boolean(),
  })
  .transform((d, ctx) => {
    const num = parseOfficialNumber(d.officialNumber);
    if (!num) {
      ctx.addIssue({ code: "custom", path: ["officialNumber"], message: "SIREN (9 chiffres) ou RNA (W suivi de 9 chiffres)" });
      return z.NEVER;
    }
    return {
      ...d,
      siren: num.siren,
      rna: num.rna,
      categoryIds: [d.categoryId],
      primaryCategoryId: d.categoryId,
      videoUrl: d.videoUrl || null,
    };
  });

export type OrganizationApplication = z.infer<typeof organizationApplicationSchema>;

/** Lit le formulaire HTML. */
export function parseApplicationForm(form: FormData) {
  const s = (k: string) => {
    const v = form.get(k);
    return typeof v === "string" ? v : "";
  };
  return organizationApplicationSchema.safeParse({
    name: s("name"),
    officialNumber: s("officialNumber"),
    addressLine1: s("addressLine1"),
    postalCode: s("postalCode"),
    city: s("city"),
    description: s("description"),
    contactEmail: s("contactEmail"),
    categoryId: s("categoryId"),
    website: s("website"),
    videoUrl: s("videoUrl"),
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
