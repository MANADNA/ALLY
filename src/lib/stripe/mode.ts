/**
 * Garde-fou : pendant le développement, seules les clés de TEST Stripe sont acceptées.
 * Une clé « live » n'est utilisée que si STRIPE_ALLOW_LIVE=oui (décision explicite, à l'ouverture).
 */
export type StripeKeyCheck =
  | { ok: true; mode: "test" | "live" }
  | { ok: false; reason: "absente" | "format" | "live_interdite" };

export function checkStripeSecretKey(key: string | undefined, allowLive: string | undefined): StripeKeyCheck {
  const k = key?.trim();
  if (!k) return { ok: false, reason: "absente" };
  if (/^(sk|rk)_test_/.test(k)) return { ok: true, mode: "test" };
  if (/^(sk|rk)_live_/.test(k)) return allowLive === "oui" ? { ok: true, mode: "live" } : { ok: false, reason: "live_interdite" };
  return { ok: false, reason: "format" };
}

/** État d'un compte Express tel que renvoyé par Stripe, réduit à ce qui nous sert. */
export interface ConnectStatus {
  detailsSubmitted: boolean;
  payoutsEnabled: boolean;
  transfersActive: boolean;
}

export function connectStatusFromAccount(a: {
  details_submitted?: boolean | null;
  payouts_enabled?: boolean | null;
  capabilities?: { transfers?: string | null } | null;
}): ConnectStatus {
  return {
    detailsSubmitted: Boolean(a.details_submitted),
    payoutsEnabled: Boolean(a.payouts_enabled),
    transfersActive: a.capabilities?.transfers === "active",
  };
}

/** Un bénéficiaire peut recevoir des virements quand son inscription est complète et active. */
export function canReceiveTransfers(s: ConnectStatus): boolean {
  return s.detailsSubmitted && s.transfersActive;
}

export function connectStatusLabel(s: ConnectStatus, hasAccount: boolean): { label: string; tone: "ok" | "warn" | "todo" } {
  if (!hasAccount) return { label: "Paiements non activés", tone: "todo" };
  if (canReceiveTransfers(s)) return { label: s.payoutsEnabled ? "Paiements activés" : "Activé, virements bancaires en attente", tone: "ok" };
  if (s.detailsSubmitted) return { label: "Vérification en cours chez Stripe", tone: "warn" };
  return { label: "Inscription Stripe à terminer", tone: "warn" };
}
