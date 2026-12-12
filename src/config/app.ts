/**
 * Configuration globale de l'application.
 * Le nom « ALLY » est PROVISOIRE (alternatives : Cairn, Mano, Soli, Alia).
 * Ne jamais écrire le nom en dur ailleurs : toujours importer APP_NAME.
 */
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? "ALLY";

/** Devise par défaut. Tous les montants sont des entiers en centimes. */
export const DEFAULT_CURRENCY = "eur" as const;

/** 1 % = 100 points de base (bps). 100 % = 10 000 bps. */
export const BPS_100_PERCENT = 10_000;
