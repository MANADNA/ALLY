import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { connectStatusLabel, type ConnectStatus } from "@/lib/stripe/mode";

/** Carte « Recevoir les paiements » : état du compte Stripe et bouton d'inscription. */
export function ConnectPanel({ status, hasAccount, stripeReady, action, dashboardUrl, who, error }: {
  status: ConnectStatus; hasAccount: boolean; stripeReady: boolean; action: () => Promise<void>;
  dashboardUrl: string | null; who: "pro" | "ong"; error?: string;
}) {
  const s = connectStatusLabel(status, hasAccount);
  const tone = s.tone === "ok" ? "success" : s.tone === "warn" ? "warning" : "neutral";
  const done = s.tone === "ok";
  return (
    <Card className="flex flex-col items-start gap-4">
      <div className="flex w-full flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Recevoir les paiements</h2>
        <Badge tone={tone}>{s.label}</Badge>
      </div>
      <p className="text-sm text-ink-700">
        {who === "pro"
          ? "Pour encaisser, vous ouvrez un compte de paiement chez Stripe, notre prestataire sécurisé. L’argent de chaque vente vous est reversé automatiquement, et la part de l’association lui est envoyée directement."
          : "Pour recevoir les dons, votre association ouvre un compte de paiement chez Stripe, notre prestataire sécurisé. Chaque don vous est reversé automatiquement, sans intermédiaire."}
      </p>
      <ul className="flex flex-col gap-1 text-sm text-ink-500">
        <li>• Prévoir : pièce d’identité du représentant, IBAN{who === "ong" ? ", numéro RNA ou SIREN" : ", SIRET si vous en avez un"}.</li>
        <li>• Environ 5 minutes. Vos données bancaires restent chez Stripe, nous ne les voyons jamais.</li>
      </ul>
      {!stripeReady ? (
        <p className="rounded-xl bg-warning-50 px-3 py-2 text-sm text-warning-700">Les paiements ne sont pas encore configurés sur la plateforme (clés Stripe absentes).</p>
      ) : (
        <div className="flex flex-wrap gap-3">
          {done && who === "pro" && <ButtonLink href="/pro/liens/nouveau">Créer un lien de paiement</ButtonLink>}
          {!done && (
            <form action={action}><Button type="submit">{hasAccount ? "Continuer l’inscription Stripe" : "Activer les paiements"}</Button></form>
          )}
          {dashboardUrl && <a href={dashboardUrl} target="_blank" rel="noreferrer" className="rounded-xl border border-brand-100 px-4 py-2.5 text-sm font-semibold text-ink-700 hover:bg-brand-50">Mon espace Stripe (virements, IBAN)</a>}
        </div>
      )}
      {error && <p className="text-sm text-danger-700">{error}</p>}
    </Card>
  );
}
