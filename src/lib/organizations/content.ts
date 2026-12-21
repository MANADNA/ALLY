import { z } from "zod";
import { MoneyParseError, parseEurosToCents } from "@/lib/money/parse";
import { videoEmbedUrl } from "./media";

/** Adresse d'image ou de site : https uniquement (les images s'affichent chez les visiteurs). */
const optionalHttpsUrl = (message: string) =>
  z.string().trim()
    .transform((v) => (v === "" ? null : /^https?:\/\//i.test(v) ? v.replace(/^http:/i, "https:") : `https://${v}`))
    .pipe(z.url({ message, protocol: /^https$/ }).nullable());

const optionalEuros = z.string().trim().transform((v, ctx) => {
  if (v === "") return null;
  try {
    const cents = parseEurosToCents(v);
    if (cents <= 0) throw new MoneyParseError("zéro");
    return cents;
  } catch {
    ctx.addIssue({ code: "custom", message: "Montant invalide (ex. 1 500 ou 1 500,50)" });
    return z.NEVER;
  }
});

/** Fiche publique modifiable par l'association. Le nom et le statut fiscal restent validés par l'équipe. */
export const organizationProfileSchema = z.object({
  description: z.string().trim().min(30, "Présentez l’association en quelques phrases (30 caractères minimum)").max(2000),
  website: optionalHttpsUrl("Adresse de site invalide"),
  logoUrl: optionalHttpsUrl("Adresse du logo invalide (https://…)"),
  coverImageUrl: optionalHttpsUrl("Adresse de la photo invalide (https://…)"),
  videoUrl: z.string().trim().max(300)
    .refine((v) => v === "" || videoEmbedUrl(v) !== null, "Collez un lien YouTube ou Vimeo")
    .transform((v) => v || null),
  contactEmail: z.union([z.literal(""), z.email("Email invalide")]).transform((v) => v || null),
});

export const projectSchema = z.object({
  title: z.string().trim().min(3, "Titre trop court").max(120),
  summary: z.string().trim().max(2000),
  imageUrl: optionalHttpsUrl("Adresse de la photo invalide (https://…)"),
  goalCents: optionalEuros,
});

export const POST_KINDS = ["news", "result", "message"] as const;
export type PostKind = (typeof POST_KINDS)[number];
export const POST_KIND_LABELS: Record<PostKind, string> = {
  news: "Actualité",
  result: "Résultat",
  message: "Message à la communauté",
};

export const postSchema = z.object({
  kind: z.enum(POST_KINDS),
  title: z.string().trim().min(3, "Titre trop court").max(120),
  body: z.string().trim().max(5000),
  projectId: z.union([z.literal(""), z.uuid()]).transform((v) => v || null),
  imageUrl: optionalHttpsUrl("Adresse de la photo invalide (https://…)"),
  impactValue: z.string().trim().transform((v, ctx) => {
    if (v === "") return null;
    const n = v.replace(/[\s  ]/g, "");
    if (!/^\d{1,12}$/.test(n)) {
      ctx.addIssue({ code: "custom", message: "Nombre entier attendu (ex. 1200)" });
      return z.NEVER;
    }
    return Number(n);
  }),
  impactUnit: z.string().trim().max(60).transform((v) => v || null),
}).refine((p) => (p.impactValue === null) === (p.impactUnit === null), {
  message: "Indiquez le chiffre ET ce qu’il mesure (ex. 1200 repas servis)", path: ["impactUnit"],
});

/** FormData → objet brut (champs absents = chaîne vide). */
export function formFields<K extends string>(form: FormData, keys: readonly K[]): Record<K, string> {
  return Object.fromEntries(keys.map((k) => [k, String(form.get(k) ?? "")])) as Record<K, string>;
}

/** Nombre affiché à la française : 1200 → « 1 200 ». */
export function formatCount(n: number): string {
  return new Intl.NumberFormat("fr-FR").format(n);
}

/** Additionne les chiffres d’impact publiés, par unité (« repas servis », « arbres plantés »…), sans tenir compte de la casse. */
export function impactByUnit(posts: { hidden: boolean; impact_value: number | null; impact_unit: string | null }[]): { unit: string; value: number }[] {
  const map = new Map<string, { unit: string; value: number }>();
  for (const p of posts) {
    if (p.hidden || p.impact_value === null || !p.impact_unit) continue;
    const unit = p.impact_unit.trim();
    const key = unit.toLocaleLowerCase("fr");
    const cur = map.get(key) ?? { unit, value: 0 };
    cur.value += p.impact_value;
    map.set(key, cur);
  }
  return [...map.values()].sort((a, b) => b.value - a.value);
}
