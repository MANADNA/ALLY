import { redirect } from "next/navigation";
import { Suspense } from "react";
import { OnboardingFrame, StepCard, StripeChecklist } from "@/components/onboarding/Onboarding";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ApplicationForm } from "@/app/associations/inscription/ApplicationForm";
import { startOrgOnboarding } from "@/app/ong/paiements/actions";
import { getSessionUser } from "@/lib/auth/session";
import { formatCents } from "@/lib/money/parse";
import { loadOnboarding } from "@/lib/onboarding/state";
import { orgStep, type OrgStep } from "@/lib/onboarding/steps";
import { getOrganizationProfile } from "@/lib/organizations/posts";
import { listCategories } from "@/lib/organizations/queries";
import { payoutSummary, releaseWaitingPayouts } from "@/lib/payments/payouts-summary";
import { connectErrorMessage } from "@/lib/stripe/errors";
import { stripeConfigured } from "@/lib/stripe/server";

const STEPS = ["Votre association", "Vérification", "Activer les dons"];
const INDEX: Record<OrgStep, number> = { application: 0, review: 1, refused: 1, payments: 2, done: 3 };
const TITLES: Record<OrgStep, string> = {
  application: "Inscrire votre association", review: "Demande bien reçue", refused: "Votre demande",
  payments: "Activer les dons", done: "",
};

type SP = Promise<Record<string, string | undefined>>;

async function Content({ searchParams }: { searchParams: SP }) {
  const user = await getSessionUser();
  if (!user) redirect("/connexion?suite=/bienvenue/association");
  const sp = await searchParams;
  const { state, org } = await loadOnboarding(user, { fresh: true });
  const step = orgStep(state.org);
  if (org && state.org?.stripeReady) await releaseWaitingPayouts({ organizationId: org.id });
  if (step === "done") redirect("/ong");
  const profile = org && (step === "review" || step === "refused") ? await getOrganizationProfile(org.id) : null;
  const waiting = org && step === "payments" ? await payoutSummary({ organizationId: org.id }) : null;
  const error = connectErrorMessage(sp.erreur, sp.detail, state.isAdmin);

  return (
    <OnboardingFrame title={TITLES[step]} steps={STEPS} current={INDEX[step]}
      subtitle={step === "application" ? "Deux minutes suffisent. Notre équipe vérifie chaque association avant sa mise en ligne." : undefined}>
      {step === "application" && (
        <StepCard><ApplicationForm categories={await listCategories()} defaultEmail={user.email ?? ""} /></StepCard>
      )}
      {step === "review" && (
        <StepCard>
          <p className="text-lg font-bold">Merci, la demande pour « {org?.name} » est envoyée ✓</p>
          <p className="text-ink-700">
            Notre équipe vérifie votre association. Dès qu’elle est validée, vous recevez un e-mail avec un bouton pour activer les dons.
          </p>
          {profile?.review_note && (
            <p className="rounded-xl bg-warning-50 px-4 py-3 text-sm text-warning-700">Message de notre équipe : {profile.review_note}</p>
          )}
        </StepCard>
      )}
      {step === "refused" && (
        <StepCard>
          <p className="text-ink-700">Votre association n’est pas (ou plus) en ligne sur la plateforme.</p>
          {profile?.review_note && <p className="rounded-xl bg-warning-50 px-4 py-3 text-sm text-warning-700">{profile.review_note}</p>}
          <p className="text-sm text-ink-500">Une question ? Répondez simplement à l’e-mail que vous avez reçu.</p>
        </StepCard>
      )}
      {step === "payments" && (
        <StepCard>
          {waiting && waiting.waitingCents > 0 && (
            <p className="rounded-xl bg-success-50 px-4 py-3 font-semibold text-success-600">
              {formatCents(waiting.waitingCents)} de dons vous attendent déjà. Ils vous seront versés automatiquement dès l’activation.
            </p>
          )}
          {org?.stripe_details_submitted ? (
            <>
              <p className="font-semibold">Merci ! Stripe vérifie vos informations.</p>
              <p className="text-sm text-ink-500">C’est souvent immédiat, parfois quelques minutes.</p>
              <div className="flex flex-wrap gap-3">
                <ButtonLink href="/bienvenue/association">Actualiser</ButtonLink>
                <ButtonLink href="/ong" variant="secondary">Aller à mon espace</ButtonLink>
              </div>
            </>
          ) : (
            <>
              <p className="text-ink-700">
                Votre association est validée 🎉 Pour recevoir les dons directement sur votre compte, notre partenaire Stripe
                a besoin de trois choses. Nous avons déjà rempli le reste (nom, adresse, SIREN).
              </p>
              <StripeChecklist items={["Le RIB de l’association", "La pièce d’identité du représentant", "L’accord avec les conditions de Stripe"]} />
              {stripeConfigured() ? (
                <form action={startOrgOnboarding}>
                  <input type="hidden" name="retour" value="/bienvenue/association" />
                  <Button type="submit" className="w-full sm:w-auto">{org?.stripe_account_id ? "Reprendre chez Stripe" : "Activer les dons"}</Button>
                </form>
              ) : (
                <p className="rounded-xl bg-warning-50 px-3 py-2 text-sm text-warning-700">Les paiements ne sont pas encore configurés sur la plateforme.</p>
              )}
              <p className="text-xs text-ink-500">Environ 3 minutes. {`L’argent ne transite jamais par nous : Stripe le verse directement à l’association.`}</p>
            </>
          )}
          {error && <p className="text-sm text-danger-700">{error}</p>}
        </StepCard>
      )}
    </OnboardingFrame>
  );
}

export default function BienvenueAssociationPage({ searchParams }: { searchParams: SP }) {
  return (
    <Suspense fallback={<OnboardingFrame title="Votre association"><p className="text-ink-500">Chargement…</p></OnboardingFrame>}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
