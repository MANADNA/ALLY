import type Stripe from "stripe";
import { processStripeEvent } from "@/lib/payments/processing";
import { createPaymentStore } from "@/lib/payments/store";
import { createStripeGateway } from "@/lib/payments/stripe-gateway";
import { getStripe } from "@/lib/stripe/server";
import { acceptsEventMode, webhookSecrets } from "@/lib/stripe/webhook";

/**
 * Webhook Stripe (étape 5). Seuls les événements signés par Stripe sont acceptés.
 * Réponse 200 = traité (ou déjà traité) ; 500 = Stripe renverra l'événement plus tard.
 */
export async function POST(request: Request) {
  const stripe = getStripe();
  const secrets = webhookSecrets(process.env);
  if (!stripe || secrets.length === 0) {
    console.error("[webhook] Stripe ou STRIPE_WEBHOOK_SECRET non configuré");
    return Response.json({ erreur: "webhook non configuré" }, { status: 503 });
  }
  const signature = request.headers.get("stripe-signature");
  if (!signature) return Response.json({ erreur: "signature absente" }, { status: 400 });
  // Corps brut obligatoire : la signature porte sur les octets exacts envoyés par Stripe.
  const body = await request.text();

  let event: Stripe.Event | null = null;
  for (const secret of secrets) {
    try {
      event = await stripe.webhooks.constructEventAsync(body, signature, secret);
      break;
    } catch {
      // essayer le secret suivant
    }
  }
  if (!event) return Response.json({ erreur: "signature invalide" }, { status: 400 });

  if (!acceptsEventMode(event.livemode, process.env.STRIPE_ALLOW_LIVE)) {
    console.error("[webhook] événement réel ignoré (mode test uniquement)", event.id);
    return Response.json({ resultat: "ignore_mode_reel" });
  }

  try {
    const resultat = await processStripeEvent(event, {
      store: createPaymentStore(),
      stripe: createStripeGateway(stripe),
      log: (m, d) => console.error(m, d),
    });
    return Response.json({ resultat });
  } catch (e) {
    console.error("[webhook] échec du traitement", event.type, event.id, e instanceof Error ? e.message : e);
    return Response.json({ erreur: "traitement impossible, nouvel essai attendu" }, { status: 500 });
  }
}
