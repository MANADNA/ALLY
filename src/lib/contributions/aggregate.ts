/**
 * Contributions (paiements solidaires) vues par une association ou par un particulier.
 * Logique pure, testée sans base de données. Montants en centimes entiers, jamais recalculés :
 * on additionne seulement les décompositions figées au moment du paiement.
 */

export type ContributionStatus = "confirmed" | "succeeded" | "partially_refunded" | "refunded" | "disputed";

export interface Contribution {
  /** Identifiant de la transaction, ou de la session de paiement tant que la transaction n'existe pas. */
  id: string;
  source: "transaction" | "checkout";
  checkoutSessionRef: string | null;
  createdAt: string;
  status: ContributionStatus;
  grossCents: number;
  priceCents: number;
  ngoTotalCents: number;
  freeDonationCents: number;
  professionalContributionCents: number;
  platformTipCents: number;
  organizationId: string;
  organizationName: string;
  organizationSlug: string | null;
  organizationTaxReceipt: "eligible" | "not_eligible" | "unknown";
  professionalId: string;
  professionalName: string;
  professionalKind: "artist" | "merchant" | null;
  encashmentId: string;
  encashmentTitle: string;
  donorKey: string | null;
}

/**
 * Réunit les transactions définitives (étape 5, webhook) et les paiements confirmés qui n'ont pas
 * encore leur transaction. Une même vente n'est jamais comptée deux fois (référence Stripe commune).
 */
export function mergeContributions(transactions: Contribution[], checkouts: Contribution[]): Contribution[] {
  const known = new Set(transactions.map((t) => t.checkoutSessionRef).filter((r): r is string => Boolean(r)));
  const pending = checkouts.filter((c) => !c.checkoutSessionRef || !known.has(c.checkoutSessionRef));
  return [...transactions, ...pending].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Une contribution remboursée en totalité ne compte plus dans les totaux (l'ONG garde sa part, voir DECISIONS). */
export function countsInTotals(c: Contribution): boolean {
  return c.status !== "refunded" || c.ngoTotalCents > 0;
}

export interface Totals {
  count: number;
  grossCents: number;
  ngoTotalCents: number;
  freeDonationCents: number;
  contributors: number;
  organizations: number;
  professionals: number;
}

export function computeTotals(list: Contribution[]): Totals {
  const kept = list.filter(countsInTotals);
  const donors = new Set(kept.map((c) => c.donorKey ?? `paiement:${c.id}`));
  return {
    count: kept.length,
    grossCents: sum(kept.map((c) => c.grossCents)),
    ngoTotalCents: sum(kept.map((c) => c.ngoTotalCents)),
    freeDonationCents: sum(kept.map((c) => c.freeDonationCents)),
    contributors: donors.size,
    organizations: new Set(kept.map((c) => c.organizationId)).size,
    professionals: new Set(kept.map((c) => c.professionalId)).size,
  };
}

export interface Group {
  key: string;
  label: string;
  count: number;
  ngoTotalCents: number;
  grossCents: number;
  lastAt: string;
}

/** Regroupe par artiste/commerçant, par encaissement (campagne) ou par association. Tri : montant reversé décroissant. */
export function groupContributions(list: Contribution[], by: "professional" | "encashment" | "organization"): Group[] {
  const map = new Map<string, Group>();
  for (const c of list.filter(countsInTotals)) {
    const [key, label] =
      by === "professional" ? [c.professionalId, c.professionalName]
        : by === "encashment" ? [c.encashmentId, c.encashmentTitle]
          : [c.organizationId, c.organizationName];
    const g = map.get(key) ?? { key, label, count: 0, ngoTotalCents: 0, grossCents: 0, lastAt: c.createdAt };
    g.count += 1;
    g.ngoTotalCents += c.ngoTotalCents;
    g.grossCents += c.grossCents;
    if (c.createdAt > g.lastAt) g.lastAt = c.createdAt;
    map.set(key, g);
  }
  return [...map.values()].sort((a, b) => b.ngoTotalCents - a.ngoTotalCents || a.label.localeCompare(b.label, "fr"));
}

/** Un point d'histogramme : une période (mois ou semaine) et le montant reversé. */
export interface SeriesPoint {
  key: string; // AAAA-MM pour un mois, AAAA-MM-JJ (lundi) pour une semaine
  label: string; // « déc. » ou « 14 déc. »
  cents: number;
}

export type MonthPoint = SeriesPoint;

const MONTHS_FR = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

/** Montant reversé aux associations, mois par mois, sur les `months` derniers mois (fuseau Europe/Paris). */
export function monthlySeries(list: Contribution[], months: number, now: Date): MonthPoint[] {
  const [y, m] = parisYearMonth(now);
  const points: MonthPoint[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const total = y * 12 + (m - 1) - i;
    const year = Math.floor(total / 12);
    const month = (total % 12) + 1;
    points.push({ key: `${year}-${String(month).padStart(2, "0")}`, label: MONTHS_FR[month - 1], cents: 0 });
  }
  const index = new Map(points.map((p, i) => [p.key, i]));
  for (const c of list.filter(countsInTotals)) {
    const [cy, cm] = parisYearMonth(new Date(c.createdAt));
    const i = index.get(`${cy}-${String(cm).padStart(2, "0")}`);
    if (i !== undefined) points[i].cents += c.ngoTotalCents;
  }
  return points;
}

const DAY_MS = 86_400_000;

/**
 * Montant reversé aux associations, semaine par semaine (du lundi au dimanche, heure de Paris),
 * sur les `weeks` dernières semaines, la semaine en cours comprise.
 */
export function weeklySeries(list: Contribution[], weeks: number, now: Date): SeriesPoint[] {
  const today = parisDayNumber(now);
  const weekday = (new Date(today * DAY_MS).getUTCDay() + 6) % 7; // 0 = lundi
  const firstMonday = today - weekday - (weeks - 1) * 7;
  const points: SeriesPoint[] = [];
  for (let i = 0; i < weeks; i++) {
    const monday = new Date((firstMonday + i * 7) * DAY_MS);
    points.push({
      key: monday.toISOString().slice(0, 10),
      label: `${monday.getUTCDate()} ${MONTHS_FR[monday.getUTCMonth()]}`,
      cents: 0,
    });
  }
  for (const c of list.filter(countsInTotals)) {
    const i = Math.floor((parisDayNumber(new Date(c.createdAt)) - firstMonday) / 7);
    if (i >= 0 && i < weeks) points[i].cents += c.ngoTotalCents;
  }
  return points;
}

/** Numéro du jour calendaire à Paris (jours écoulés depuis le 1er janvier 1970). */
function parisDayNumber(d: Date): number {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(d);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return Math.round(Date.UTC(get("year"), get("month") - 1, get("day")) / DAY_MS);
}

function parisYearMonth(d: Date): [number, number] {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit" }).formatToParts(d);
  return [Number(parts.find((p) => p.type === "year")?.value), Number(parts.find((p) => p.type === "month")?.value)];
}

/** Part d'un paiement qui peut ouvrir droit à un reçu fiscal : seulement le don libre du client, si l'ONG est habilitée. */
export function receiptEligibleCents(c: Contribution): number {
  return c.organizationTaxReceipt === "eligible" && c.status !== "refunded" ? c.freeDonationCents : 0;
}

export const STATUS_LABELS: Record<ContributionStatus, string> = {
  confirmed: "Payé",
  succeeded: "Payé et réparti",
  partially_refunded: "Remboursé en partie",
  refunded: "Remboursé",
  disputed: "Contesté",
};

/** Centimes → « 12,50 » pour un tableur (sans symbole, virgule décimale, aucun calcul en virgule flottante). */
export function centsToCsvAmount(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)},${String(abs % 100).padStart(2, "0")}`;
}

/** CSV au format attendu par Excel en France (point-virgule, BOM UTF-8). */
export function toCsv(header: string[], rows: (string | number)[][]): string {
  const cell = (v: string | number) => {
    const s = String(v);
    // Neutralise les formules (=, +, -, @) qu'un tableur exécuterait.
    const safe = /^[=+\-@\t\r]/.test(s) && !/^-?\d+(,\d+)?$/.test(s) ? `'${s}` : s;
    return /[;"\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return "\uFEFF" + [header, ...rows].map((r) => r.map(cell).join(";")).join("\r\n") + "\r\n";
}

function sum(values: number[]): number {
  return values.reduce((a, b) => a + b, 0);
}

export type PayoutStatus = "pending" | "in_transit" | "paid" | "failed" | "canceled";

export const PAYOUT_STATUS: Record<PayoutStatus, { label: string; tone: "success" | "warning" | "brand" | "neutral" }> = {
  pending: { label: "En préparation", tone: "brand" },
  in_transit: { label: "En cours de virement", tone: "brand" },
  paid: { label: "Viré", tone: "success" },
  failed: { label: "Échec, nouvel essai prévu", tone: "warning" },
  canceled: { label: "Annulé", tone: "neutral" },
};
