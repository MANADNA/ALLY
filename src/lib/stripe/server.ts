import "server-only";
import Stripe from "stripe";
import { checkStripeSecretKey } from "./mode";

let client: Stripe | null = null;

/** Client Stripe côté serveur, ou null si les paiements ne sont pas encore configurés. */
export function getStripe(): Stripe | null {
  const check = checkStripeSecretKey(process.env.STRIPE_SECRET_KEY, process.env.STRIPE_ALLOW_LIVE);
  if (!check.ok) {
    if (check.reason === "live_interdite") console.error("[stripe] Clé live refusée : mode test uniquement.");
    return null;
  }
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY!.trim(), { appInfo: { name: "plateforme-solidaire" } });
  return client;
}

export function stripeConfigured(): boolean {
  return getStripe() !== null;
}
