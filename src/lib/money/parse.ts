/**
 * Saisie d'argent et de pourcentages SANS nombre à virgule flottante.
 * « 1 000,50 » → 100050 centimes ; « 12,5 » % → 1250 points de base.
 */
export class MoneyParseError extends Error {}

function normalize(input: string): string {
  return input.replace(/[\s  €%]/g, "").replace(",", ".");
}

/** Montant en euros saisi par un humain → centimes entiers. 2 décimales maximum. */
export function parseEurosToCents(input: string): number {
  const s = normalize(input);
  const m = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(s);
  if (!m) throw new MoneyParseError(`Montant invalide : « ${input} »`);
  const cents = Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  if (!Number.isSafeInteger(cents)) throw new MoneyParseError("Montant trop grand");
  return cents;
}

/** Pourcentage saisi (0 à 100, 2 décimales maximum) → points de base entiers. */
export function parsePercentToBps(input: string): number {
  const s = normalize(input);
  const m = /^(\d{1,3})(?:\.(\d{1,2}))?$/.exec(s);
  if (!m) throw new MoneyParseError(`Pourcentage invalide : « ${input} »`);
  const bps = Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  if (bps > 10_000) throw new MoneyParseError("Le pourcentage ne peut pas dépasser 100 %");
  return bps;
}

/** Affichage uniquement. */
export function formatCents(cents: number): string {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(cents / 100);
}

export function formatBps(bps: number): string {
  return `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(bps / 100)} %`;
}

/** Valeur pré-remplie d'un champ de saisie (centimes → « 12,50 »). */
export function centsToInput(cents: number): string {
  const e = Math.trunc(cents / 100);
  const c = cents % 100;
  return c === 0 ? String(e) : `${e},${String(c).padStart(2, "0")}`;
}

export function bpsToInput(bps: number): string {
  const p = Math.trunc(bps / 100);
  const d = bps % 100;
  return d === 0 ? String(p) : `${p},${String(d).padStart(2, "0").replace(/0$/, "")}`;
}
