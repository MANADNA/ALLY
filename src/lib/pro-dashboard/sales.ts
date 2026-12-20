/**
 * Tableau de bord professionnel : calculs purs (sans base de données), testés unitairement.
 *
 * Une « vente » vient de deux sources :
 * - une transaction définitive (créée par le webhook Stripe, étape 5), qui fait foi ;
 * - à défaut, une session de paiement terminée (étape 4) dont la transaction n'existe pas encore.
 * Les montants sont relus tels qu'ils ont été figés au paiement : rien n'est recalculé.
 */

export type SaleStatus = "pending" | "succeeded" | "partially_refunded" | "refunded" | "disputed" | "failed" | "confirming";

export interface Sale {
  /** Identifiant d'URL : « t-<uuid> » (transaction) ou « c-<uuid> » (session de paiement). */
  key: string;
  status: SaleStatus;
  createdAt: string;
  encashmentTitle: string;
  organizationId: string;
  organizationName: string;
  /** Payé par le client (prix + don libre + contribution à la plateforme). */
  grossCents: number;
  priceCents: number;
  ngoShareBps: number;
  freeDonationCents: number;
  professionalContributionCents: number;
  ngoTotalCents: number;
  platformTipCents: number;
  professionalNetCents: number;
}

export interface TransactionRow {
  id: string;
  status: Exclude<SaleStatus, "confirming">;
  created_at: string;
  succeeded_at: string | null;
  stripe_checkout_session_id: string | null;
  gross_cents: number;
  price_cents: number;
  ngo_share_bps: number;
  free_donation_cents: number;
  professional_contribution_cents: number;
  ngo_total_cents: number;
  platform_tip_cents: number;
  professional_net_cents: number;
  organization_id: string;
  encashment: { title: string } | null;
  organization: { name: string } | null;
}

export interface CheckoutRow {
  id: string;
  created_at: string;
  completed_at: string | null;
  stripe_checkout_session_id: string | null;
  gross_cents: number;
  price_cents: number;
  ngo_share_bps: number;
  free_donation_cents: number;
  professional_contribution_cents: number;
  ngo_total_cents: number;
  platform_tip_cents: number;
  professional_net_cents: number;
  organization_id: string;
  encashment: { title: string } | null;
  organization: { name: string } | null;
}

export const SALE_STATUS_LABELS: Record<SaleStatus, string> = {
  confirming: "En confirmation",
  pending: "En attente",
  succeeded: "Payée",
  partially_refunded: "Remboursée en partie",
  refunded: "Remboursée",
  disputed: "Contestée",
  failed: "Échouée",
};

/** Ventes prises en compte dans les chiffres clés. */
export function countsInTotals(status: SaleStatus): boolean {
  return status === "succeeded" || status === "partially_refunded" || status === "disputed" || status === "confirming";
}

/** Fusionne transactions et sessions terminées, sans doublon, de la plus récente à la plus ancienne. */
export function mergeSales(transactions: TransactionRow[], checkouts: CheckoutRow[]): Sale[] {
  const covered = new Set(transactions.map((t) => t.stripe_checkout_session_id).filter(Boolean));
  const sales: Sale[] = transactions.map((t) => ({
    key: `t-${t.id}`,
    status: t.status,
    createdAt: t.succeeded_at ?? t.created_at,
    encashmentTitle: t.encashment?.title ?? "—",
    organizationId: t.organization_id,
    organizationName: t.organization?.name ?? "—",
    grossCents: t.gross_cents,
    priceCents: t.price_cents,
    ngoShareBps: t.ngo_share_bps,
    freeDonationCents: t.free_donation_cents,
    professionalContributionCents: t.professional_contribution_cents,
    ngoTotalCents: t.ngo_total_cents,
    platformTipCents: t.platform_tip_cents,
    professionalNetCents: t.professional_net_cents,
  }));
  for (const c of checkouts) {
    if (c.stripe_checkout_session_id && covered.has(c.stripe_checkout_session_id)) continue;
    sales.push({
      key: `c-${c.id}`,
      status: "confirming",
      createdAt: c.completed_at ?? c.created_at,
      encashmentTitle: c.encashment?.title ?? "—",
      organizationId: c.organization_id,
      organizationName: c.organization?.name ?? "—",
      grossCents: c.gross_cents,
      priceCents: c.price_cents,
      ngoShareBps: c.ngo_share_bps,
      freeDonationCents: c.free_donation_cents,
      professionalContributionCents: c.professional_contribution_cents,
      ngoTotalCents: c.ngo_total_cents,
      platformTipCents: c.platform_tip_cents,
      professionalNetCents: c.professional_net_cents,
    });
  }
  return sales.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export interface SalesSummary {
  count: number;
  /** Chiffre d'affaires : somme des prix de vente. */
  revenueCents: number;
  /** Total reversé aux associations (part + dons libres des clients + contributions). */
  ngoTotalCents: number;
  professionalNetCents: number;
  freeDonationCents: number;
  associations: number;
}

export function summarize(sales: Sale[]): SalesSummary {
  const counted = sales.filter((s) => countsInTotals(s.status));
  return {
    count: counted.length,
    revenueCents: counted.reduce((n, s) => n + s.priceCents, 0),
    ngoTotalCents: counted.reduce((n, s) => n + s.ngoTotalCents, 0),
    professionalNetCents: counted.reduce((n, s) => n + s.professionalNetCents, 0),
    freeDonationCents: counted.reduce((n, s) => n + s.freeDonationCents, 0),
    associations: new Set(counted.map((s) => s.organizationId)).size,
  };
}

export interface DayPoint {
  /** AAAA-MM-JJ, heure de Paris. */
  day: string;
  revenueCents: number;
  ngoCents: number;
}

/** Jour calendaire à Paris (les ventes du soir ne basculent pas au lendemain en UTC). */
export function parisDay(iso: string | Date): string {
  return new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" })
    .format(typeof iso === "string" ? new Date(iso) : iso);
}

/** Série quotidienne sur les `days` derniers jours (aujourd'hui inclus), jours vides à zéro. */
export function dailySeries(sales: Sale[], days: number, now: Date = new Date()): DayPoint[] {
  const points: DayPoint[] = [];
  const index = new Map<string, DayPoint>();
  for (let i = days - 1; i >= 0; i--) {
    const day = parisDay(new Date(now.getTime() - i * 86_400_000));
    if (index.has(day)) continue; // changement d'heure
    const p = { day, revenueCents: 0, ngoCents: 0 };
    points.push(p);
    index.set(day, p);
  }
  for (const s of sales) {
    if (!countsInTotals(s.status)) continue;
    const p = index.get(parisDay(s.createdAt));
    if (!p) continue;
    p.revenueCents += s.priceCents;
    p.ngoCents += s.ngoTotalCents;
  }
  return points;
}

export interface OrganizationTotal {
  organizationId: string;
  organizationName: string;
  sales: number;
  ngoTotalCents: number;
  freeDonationCents: number;
  professionalContributionCents: number;
}

/** Montants reversés par association, du plus grand au plus petit. */
export function totalsByOrganization(sales: Sale[]): OrganizationTotal[] {
  const map = new Map<string, OrganizationTotal>();
  for (const s of sales) {
    if (!countsInTotals(s.status)) continue;
    const o = map.get(s.organizationId) ?? {
      organizationId: s.organizationId, organizationName: s.organizationName,
      sales: 0, ngoTotalCents: 0, freeDonationCents: 0, professionalContributionCents: 0,
    };
    o.sales += 1;
    o.ngoTotalCents += s.ngoTotalCents;
    o.freeDonationCents += s.freeDonationCents;
    o.professionalContributionCents += s.professionalContributionCents;
    map.set(s.organizationId, o);
  }
  return [...map.values()].sort((a, b) => b.ngoTotalCents - a.ngoTotalCents);
}

export type Period = "7j" | "30j" | "12m" | "tout";
export const PERIODS: { value: Period; label: string }[] = [
  { value: "7j", label: "7 jours" },
  { value: "30j", label: "30 jours" },
  { value: "12m", label: "12 mois" },
  { value: "tout", label: "Tout" },
];

export function parsePeriod(v: string | undefined): Period {
  return PERIODS.some((p) => p.value === v) ? (v as Period) : "tout";
}

export function filterByPeriod(sales: Sale[], period: Period, now: Date = new Date()): Sale[] {
  if (period === "tout") return sales;
  const days = period === "7j" ? 7 : period === "30j" ? 30 : 365;
  const from = now.getTime() - days * 86_400_000;
  return sales.filter((s) => new Date(s.createdAt).getTime() >= from);
}

// --- Export CSV (tableur français : séparateur « ; », montants « 12,50 ») ---

/** Centimes → « 12,50 » sans passer par un nombre à virgule. */
export function centsToCsv(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)},${String(abs % 100).padStart(2, "0")}`;
}

function bpsToCsv(bps: number): string {
  const r = bps % 100;
  return r === 0 ? String(bps / 100) : `${Math.floor(bps / 100)},${String(r).padStart(2, "0").replace(/0$/, "")}`;
}

function csvCell(v: string): string {
  // Neutralise les formules (=, +, -, @) qu'un tableur exécuterait.
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[";\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export const CSV_HEADER = [
  "Date", "Référence", "Statut", "Encaissement", "Association", "Payé par le client (€)", "Prix (€)",
  "Part association (%)", "Don libre du client (€)", "Votre contribution (€)", "Total reversé à l'association (€)",
  "Contribution à la plateforme (€)", "Votre revenu net (€)",
];

export function salesToCsv(sales: Sale[]): string {
  const rows = sales.map((s) => [
    parisDay(s.createdAt), s.key, SALE_STATUS_LABELS[s.status], s.encashmentTitle, s.organizationName,
    centsToCsv(s.grossCents), centsToCsv(s.priceCents), bpsToCsv(s.ngoShareBps), centsToCsv(s.freeDonationCents),
    centsToCsv(s.professionalContributionCents), centsToCsv(s.ngoTotalCents), centsToCsv(s.platformTipCents),
    centsToCsv(s.professionalNetCents),
  ]);
  // BOM : Excel lit alors correctement les accents.
  return "\uFEFF" + [CSV_HEADER, ...rows].map((r) => r.map(csvCell).join(";")).join("\r\n") + "\r\n";
}

/** Référence d'URL d'une vente → table et identifiant, ou null si invalide. */
export function parseSaleKey(key: string): { table: "transactions" | "checkout_sessions"; id: string } | null {
  const m = /^([tc])-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.exec(key);
  if (!m) return null;
  return { table: m[1] === "t" ? "transactions" : "checkout_sessions", id: m[2].toLowerCase() };
}
