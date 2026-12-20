import { connection } from "next/server";
import { retryUnsentPayouts } from "@/lib/payments/processing";
import { createPaymentStore } from "@/lib/payments/store";
import { createStripeGateway } from "@/lib/payments/stripe-gateway";
import { getStripe } from "@/lib/stripe/server";
import { isCronAuthorized } from "@/lib/stripe/webhook";

/**
 * Relance quotidienne (Vercel Cron) des virements en attente ou en échec : ONG qui a terminé son
 * inscription Stripe, erreur passagère… Protégée par CRON_SECRET ; sans ce secret, elle est fermée.
 */
export async function GET(request: Request) {
  await connection();
  if (!isCronAuthorized(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return Response.json({ erreur: "non autorisé" }, { status: 401 });
  }
  const stripe = getStripe();
  if (!stripe) return Response.json({ erreur: "Stripe non configuré" }, { status: 503 });
  const resultat = await retryUnsentPayouts({
    store: createPaymentStore(), stripe: createStripeGateway(stripe), log: (m, d) => console.error(m, d),
  });
  return Response.json({ resultat });
}
