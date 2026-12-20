/** Secrets de signature des webhooks Stripe acceptés (compte de la plateforme, et comptes connectés en option). */
export function webhookSecrets(env: Record<string, string | undefined>): string[] {
  return [env.STRIPE_WEBHOOK_SECRET, env.STRIPE_CONNECT_WEBHOOK_SECRET]
    .map((s) => s?.trim() ?? "")
    .filter((s) => s.startsWith("whsec_"));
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

/** État du secret de webhook pour le diagnostic, sans jamais révéler sa valeur. */
export function describeWebhookSecret(value: string | undefined): string {
  const v = value?.trim();
  if (!v) return "absent (STRIPE_WEBHOOK_SECRET)";
  if (v.startsWith("whsec_")) return "ok";
  if (v.startsWith("we_")) return "valeur incorrecte : c'est l'identifiant de la destination (we_…), il faut le secret de signature (whsec_…)";
  if (/^["']/.test(v)) return "valeur incorrecte : retirer les guillemets autour du secret";
  return "valeur incorrecte : le secret de signature doit commencer par whsec_";
}
