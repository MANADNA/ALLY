const SECRET_PATTERN = /whsec_[A-Za-z0-9]+/;

/**
 * Extrait le secret de signature d'une valeur collée à la main : tolère espaces, retours à la ligne,
 * caractères invisibles, guillemets, ou la ligne entière « STRIPE_WEBHOOK_SECRET=whsec_… ».
 */
export function normalizeWebhookSecret(value: string | undefined): string | null {
  return value?.match(SECRET_PATTERN)?.[0] ?? null;
}

/** Secrets de signature des webhooks Stripe acceptés (compte de la plateforme, et comptes connectés en option). */
export function webhookSecrets(env: Record<string, string | undefined>): string[] {
  return [env.STRIPE_WEBHOOK_SECRET, env.STRIPE_CONNECT_WEBHOOK_SECRET]
    .map(normalizeWebhookSecret)
    .filter((s): s is string => s !== null);
}

/** Un événement réel (livemode) n'est traité que si le mode réel a été explicitement autorisé. */
export function acceptsEventMode(livemode: boolean, allowLive: string | undefined): boolean {
  return !livemode || allowLive === "oui";
}

/** Autorisation de la relance programmée (Vercel Cron envoie « Bearer <CRON_SECRET> »). */
export function isCronAuthorized(header: string | null, secret: string | undefined): boolean {
  const s = secret?.trim();
  if (!s || s.length < 16) return false;
  return header === `Bearer ${s}`;
}

/** État du secret de webhook pour le diagnostic, sans jamais révéler sa valeur (au plus 3 premiers caractères). */
export function describeWebhookSecret(value: string | undefined): string {
  const v = value?.trim();
  if (!v) return "absent (STRIPE_WEBHOOK_SECRET)";
  const secret = normalizeWebhookSecret(v);
  if (secret) return secret === v ? "ok" : "ok (espaces, guillemets ou texte en trop ignorés)";
  const visible = v.replace(/[\u200B-\u200D\uFEFF\u00A0\s"']/g, "");
  if (visible.startsWith("we_")) return "valeur incorrecte : c'est l'identifiant de la destination (we_…), il faut le secret de signature (whsec_…)";
  return `valeur incorrecte : le secret doit commencer par whsec_ ; la valeur enregistrée commence par « ${visible.slice(0, 3)} » et fait ${visible.length} caractères`;
}
