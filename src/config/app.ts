/**
 * Configuration globale de l'application.
 * Nom définitif : « Natisse » (domaine principal natisse.com), choisi le 20 déc. 2026.
 * Ne jamais écrire le nom en dur ailleurs : toujours importer APP_NAME.
 */
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? "Natisse";

/** Devise par défaut. Tous les montants sont des entiers en centimes. */
export const DEFAULT_CURRENCY = "eur" as const;

/** 1 % = 100 points de base (bps). 100 % = 10 000 bps. */
export const BPS_100_PERCENT = 10_000;

/** Domaine principal du site (textes juridiques, liens). Ne pas l'écrire en dur ailleurs. */
export const APP_DOMAIN = process.env.NEXT_PUBLIC_APP_DOMAIN ?? "natisse.com";
