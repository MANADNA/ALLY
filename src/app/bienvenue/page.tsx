import { redirect } from "next/navigation";
import { Suspense } from "react";
import { OnboardingFrame } from "@/components/onboarding/Onboarding";
import { getSessionUser } from "@/lib/auth/session";
import { loadOnboarding } from "@/lib/onboarding/state";
import { nextDestination } from "@/lib/onboarding/steps";
import { choosePath } from "./actions";

const CHOICES = [
  { value: "pro", emoji: "🎨", title: "Je suis un pro", text: "Artiste, commerçant ou indépendant : j’encaisse et je soutiens une cause." },
  { value: "association", emoji: "💙", title: "Je représente une association", text: "Je reçois des dons à chaque vente des pros qui nous soutiennent." },
  { value: "particulier", emoji: "🙂", title: "Je suis un particulier", text: "Je suis mes achats solidaires, mes dons et mon impact." },
] as const;

/** Après la connexion : envoie chacun à la bonne étape, ou propose le choix unique « Je suis… ». */
async function Router() {
  const user = await getSessionUser();
  if (!user) redirect("/connexion?suite=/bienvenue");
  const { state } = await loadOnboarding(user);
  const destination = nextDestination(state);
  if (destination) redirect(destination);
  return (
    <form action={choosePath} className="flex flex-col gap-3">
      {CHOICES.map((c) => (
        <button key={c.value} type="submit" name="parcours" value={c.value}
          className="flex items-center gap-4 rounded-[var(--radius-card)] border border-brand-100 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-brand-400">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-2xl" aria-hidden>{c.emoji}</span>
          <span className="flex-1">
            <span className="block text-lg font-bold text-ink-900">{c.title}</span>
            <span className="text-sm text-ink-500">{c.text}</span>
          </span>
          <span className="text-xl text-brand-600" aria-hidden>→</span>
        </button>
      ))}
    </form>
  );
}

export default function BienvenuePage() {
  return (
    <OnboardingFrame title="Bienvenue !" subtitle="Dites-nous qui vous êtes : on vous guide ensuite pas à pas.">
      <Suspense fallback={<p className="text-ink-500">Chargement…</p>}><Router /></Suspense>
    </OnboardingFrame>
  );
}
