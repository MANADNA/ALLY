/**
 * Attestation de reversement : ce qu'une association a reçu par la plateforme sur une période.
 * Logique pure, testée. Montants figés au paiement, seulement additionnés.
 */
import { countsInTotals, groupContributions, type Contribution, type Group } from "./aggregate";

export interface Period {
  from: string; // AAAA-MM-JJ (inclus, heure de Paris)
  to: string; // AAAA-MM-JJ (inclus, heure de Paris)
}

export interface AttestationSummary {
  count: number;
  ngoTotalCents: number;
  /** Dons libres des clients. */
  freeDonationCents: number;
  /** Part prise sur le prix et contributions offertes par les vendeurs. */
  sellersCents: number;
  byProfessional: Group[];
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Date du jour à Paris, AAAA-MM-JJ. */
export function parisDate(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** Période lue dans l'adresse ; par défaut l'année en cours jusqu'à aujourd'hui. Dates inversées remises dans l'ordre. */
export function parsePeriod(raw: { du?: string; au?: string; periode?: string }, now: Date): Period {
  const today = parisDate(now);
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));
  if (raw.periode === "annee-derniere") return { from: `${year - 1}-01-01`, to: `${year - 1}-12-31` };
  if (raw.periode === "mois-dernier") {
    const y = month === 1 ? year - 1 : year;
    const m = month === 1 ? 12 : month - 1;
    const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const mm = String(m).padStart(2, "0");
    return { from: `${y}-${mm}-01`, to: `${y}-${mm}-${String(last).padStart(2, "0")}` };
  }
  const from = raw.du && DATE.test(raw.du) ? raw.du : `${year}-01-01`;
  const to = raw.au && DATE.test(raw.au) ? raw.au : today;
  return from <= to ? { from, to } : { from: to, to: from };
}

export function inPeriod(c: Contribution, p: Period): boolean {
  const day = parisDate(new Date(c.createdAt));
  return day >= p.from && day <= p.to;
}

export function attestationSummary(list: Contribution[], p: Period): AttestationSummary {
  const kept = list.filter((c) => countsInTotals(c) && inPeriod(c, p));
  const ngoTotalCents = kept.reduce((a, c) => a + c.ngoTotalCents, 0);
  const freeDonationCents = kept.reduce((a, c) => a + c.freeDonationCents, 0);
  return {
    count: kept.length,
    ngoTotalCents,
    freeDonationCents,
    sellersCents: ngoTotalCents - freeDonationCents,
    byProfessional: groupContributions(kept, "professional"),
  };
}

/** « 2026-03-05 » → « 5 mars 2026 ». */
export function formatDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("fr-FR", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
}
