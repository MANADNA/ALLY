import { redirect } from "next/navigation";
import { Suspense } from "react";
import { OnboardingFrame, StepCard, StripeChecklist } from "@/components/onboarding/Onboarding";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ProForm } from "@/app/devenir-pro/ProForm";
import { startProOnboarding } from "@/app/pro/paiements/actions";
import { getSessionUser } from "@/lib/auth/session";
import { loadOnboarding } from "@/lib/onboarding/state";
import { proStep, type ProStep } from "@/lib/onboarding/steps";
import { releaseWaitingPayouts } from "@/lib/payments/payouts-summary";
import { connectErrorMessage } from "@/lib/stripe/errors";
import { stripeConfigured } from "@/lib/stripe/server";

const STEPS = ["Votre profil", "Paiements", "Premier lien"];
const INDEX: Record<ProStep, number> = { profile: 0, payments: 1, first_link: 2, done: 3 };

type SP = Promise<Record<string, string | undefined>>;

async function Content({ searchParams }: { searchParams: SP }) {
  const user = await getSessionUser();
  if (!user) redirect("/connexion?suite=/bienvenue/pro");
  const sp = await searchParams;
  const { state, pro } = await loadOnboarding(user, { fresh: true });
  const step = proStep(state.pro);
  if (pro && state.pro?.stripeReady) await releaseWaitingPayouts({ professionalId: pro.id });
  if (step === "done") redirect("/pro");
  const error = connectErrorMessage(sp.erreur, sp.detail, state.isAdmin);

  return (
    <Frame step={step}>
      {step === "profile" && <StepCard><ProForm /></StepCard>}
      {step === "payments" && (
        <StepCard>
          {pro?.stripe_details_submitted ? (
            <>
              <p className="font-semibold">Merci ! Stripe vérifie vos informations.</p>
              <p className="text-sm text-ink-500">C’est souvent immédiat, parfois quelques minutes. Vous pouvez déjà créer votre lien.</p>
              <div className="flex flex-wrap gap-3">
                <ButtonLink href="/pro/liens/nouveau">Créer mon premier lien</ButtonLink>
                <ButtonLink href="/bienvenue/pro" variant="secondary">Actualiser</ButtonLink>
              </div>
            </>
          ) : (
            <>
              <p className="text-ink-700">
                Notre partenaire Stripe vous verse l’argent de vos ventes, en toute sécurité. Nous avons déjà rempli ce que nous savons.
                Il vous demandera seulement :
              </p>
              <StripeChecklist items={["Votre pièce d’identité", "Votre IBAN (RIB)", "Votre accord avec ses conditions"]} />
              {stripeConfigured() ? (
                <form action={startProOnboarding}>
                  <input type="hidden" name="retour" value="/bienvenue/pro" />
                  <Button type="submit" className="w-full sm:w-auto">{pro?.stripe_account_id ? "Reprendre chez Stripe" : "Activer mes paiements"}</Button>
                </form>
              ) : (
                <p className="rounded-xl bg-warning-50 px-3 py-2 text-sm text-warning-700">Les paiements ne sont pas encore configurés sur la plateforme.</p>
              )}
              <p className="text-xs text-ink-500">Environ 3 minutes. Vos données bancaires restent chez Stripe.</p>
            </>
          )}
          {error && <p className="text-sm text-danger-700">{error}</p>}
        </StepCard>
      )}
      {step === "first_link" && (
        <StepCard>
          <p className="text-lg font-bold">Vos paiements sont activés 🎉</p>
          <p className="text-ink-700">Dernière étape : créez votre lien de paiement et choisissez l’association que vous soutenez.</p>
          <ButtonLink href="/pro/liens/nouveau" className="w-full sm:w-auto sm:self-start">Créer mon premier lien</ButtonLink>
        </StepCard>
      )}
    </Frame>
  );
}

function Frame({ step, children }: { step: ProStep; children: React.ReactNode }) {
  const titles: Record<ProStep, string> = {
    profile: "Votre espace pro en 1 minute", payments: "Recevoir vos paiements", first_link: "Créer votre premier lien", done: "",
  };
  return <OnboardingFrame title={titles[step]} steps={STEPS} current={INDEX[step]}>{children}</OnboardingFrame>;
}

export default function BienvenueProPage({ searchParams }: { searchParams: SP }) {
  return (
    <Suspense fallback={<OnboardingFrame title="Votre espace pro"><p className="text-ink-500">Chargement…</p></OnboardingFrame>}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
