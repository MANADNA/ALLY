import { connection } from "next/server";
import { reconcileCheckouts, retryUnsentPayouts } from "@/lib/payments/processing";
import { createPaymentStore } from "@/lib/payments/store";
import { createStripeGateway } from "@/lib/payments/stripe-gateway";
import { getStripe } from "@/lib/stripe/server";
import { isCronAuthorized } from "@/lib/stripe/webhook";

/**
 * Relance quotidienne (Vercel Cron) : rattrape les paiements dont le webhook n'est pas arrivé, puis les virements en attente ou en échec : ONG qui a terminé son
 * inscription Stripe, erreur passagère… Protégée par CRON_SECRET ; sans ce secret, elle est fermée.
 */
export async function GET(request: Request) {
  await connection();
  if (!isCronAuthorized(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return Response.json({ erreur: "non autorisé" }, { status: 401 });
  }
  const stripe = getStripe();
  if (!stripe) return Response.json({ erreur: "Stripe non configuré" }, { status: 503 });
  const deps = { store: createPaymentStore(), stripe: createStripeGateway(stripe), log: (m: string, d?: unknown) => console.error(m, d) };
  // D'abord les paiements dont le webhook n'est pas arrivé, puis les virements en attente.
  const paiements = await reconcileCheckouts(deps);
  const virements = await retryUnsentPayouts(deps);
  return Response.json({ paiements, virements });
}
