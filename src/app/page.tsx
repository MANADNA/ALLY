import Link from "next/link";
import { Suspense } from "react";
import { AuthLinkError } from "@/components/AuthLinkError";
import { HeroCarousel } from "@/components/home/HeroCarousel";
import { PartnersMap } from "@/components/home/PartnersMap";
import { PartnersMarquee } from "@/components/home/PartnersMarquee";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { HOME_PHOTOS } from "@/config/accueil";
import { SHOW_HOME_MAP } from "@/config/accueil-sections";
import { APP_NAME } from "@/config/app";
import { listMapPoints } from "@/lib/home/map";
import { MAP_COLORS } from "@/lib/home/map-colors";
import { listPaymentExamples } from "@/lib/home/queries";
import { causeIcon } from "@/lib/organizations/causes";
import { listCategories, listPublicOrganizations } from "@/lib/organizations/queries";
import { formatEuros } from "@/lib/split/split";

const PATHS = [
  {
    icon: "🏪",
    who: "Commerçant, artiste, artisan",
    steps: ["Créez votre lien de paiement ou votre QR code.", "Choisissez l’association et la part que vous lui reversez.", "Vos clients paient, chacun reçoit sa part automatiquement."],
    cta: { href: "/bienvenue", label: "Je vends" },
  },
  {
    icon: "💙",
    who: "Association",
    steps: ["Présentez votre association en quelques minutes.", "Elle est vérifiée par notre équipe.", "Vous recevez les dons directement, avec le suivi et les reçus."],
    cta: { href: "/bienvenue/association", label: "J’inscris mon association" },
  },
  {
    icon: "🛍️",
    who: "Client",
    steps: ["Vous payez comme d’habitude.", "Une part va à une association, sans rien vous coûter de plus.", "Vous suivez l’impact de vos achats dans votre espace."],
    cta: { href: "/associations", label: "Voir les associations" },
  },
];

const FAQ = [
  {
    q: `Combien coûte ${APP_NAME} ?`,
    a: "Pas d’abonnement ni de frais cachés : tout est affiché avant chaque paiement. Les clients peuvent laisser un pourboire facultatif pour faire vivre la plateforme.",
  },
  {
    q: "Comment l’argent arrive-t-il à l’association ?",
    a: "Au moment du paiement, la part de l’association est calculée puis versée sur son compte par Stripe, notre prestataire de paiement. Chaque versement est tracé.",
  },
  {
    q: "Les associations sont-elles fiables ?",
    a: "Chaque association est vérifiée à la main par notre équipe avant de pouvoir recevoir des dons : existence légale, responsables, comptes.",
  },
  {
    q: "Le paiement est-il sécurisé ?",
    a: "Oui. Les paiements passent par Stripe. Nous ne voyons ni ne gardons jamais les numéros de carte.",
  },
];

async function Partners() {
  const categories = await listCategories();
  const orgs = await listPublicOrganizations({ category: null, search: "", sort: "recentes" }, categories);
  if (orgs.length === 0) return null;
  return (
    <section className="flex flex-col gap-6 py-14">
      <div className="mx-auto max-w-2xl px-4 text-center">
        <h2 className="text-3xl font-extrabold tracking-tight">Les associations partenaires</h2>
        <p className="mt-2 text-ink-500">Toutes vérifiées par notre équipe avant de recevoir le moindre euro.</p>
      </div>
      <PartnersMarquee orgs={orgs.slice(0, 30)} />
    </section>
  );
}

async function Causes() {
  const categories = await listCategories();
  if (categories.length === 0) return null;
  return (
    <ul className="flex flex-wrap justify-center gap-2">
      {categories.map((c) => (
        <li key={c.id}>
          <Link href={`/associations?cause=${c.slug}`}
            className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink-700 ring-1 ring-inset ring-brand-100 transition hover:bg-brand-50">
            <span aria-hidden="true">{causeIcon(c.slug)}</span>{c.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function PartnersOnMap() {
  const points = await listMapPoints();
  const count = (k: "association" | "commerce") => points.filter((p) => p.kind === k).length;
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-14">
      <div className="text-center">
        <h2 className="text-3xl font-extrabold tracking-tight">Près de chez vous</h2>
        <p className="mt-2 text-ink-500">Les associations et les commerces partenaires de {APP_NAME}.</p>
      </div>
      <ul className="flex flex-wrap justify-center gap-4 text-sm font-semibold text-ink-700">
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="h-3.5 w-3.5 rounded-full ring-2 ring-white" style={{ background: MAP_COLORS.association }} />
          Associations ({count("association")})
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="h-3.5 w-3.5 rounded-full ring-2 ring-white" style={{ background: MAP_COLORS.commerce }} />
          Commerces et artistes ({count("commerce")})
        </li>
      </ul>
      <PartnersMap points={points} />
      <p className="text-center text-sm text-ink-500">
        Commerçant ou artiste ? Ajoutez l’adresse de votre boutique dans vos paramètres pour apparaître sur la carte.
      </p>
    </section>
  );
}

async function Examples() {
  const examples = await listPaymentExamples();
  if (examples.length === 0) return null;
  return (
    <section className="bg-surface px-4 py-14">
      <div className="mx-auto flex max-w-6xl flex-col gap-8">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold tracking-tight">Ce que ça donne, en vrai</h2>
          <p className="mt-2 text-ink-500">Les derniers paiements sur {APP_NAME}. Les clients restent anonymes.</p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {examples.map((e) => (
            <li key={e.id}>
              <Card className="flex h-full flex-col gap-2">
                <p className="text-sm text-ink-500">Achat chez <span className="font-semibold text-ink-700">{e.professionalName}</span></p>
                <p className="text-2xl font-extrabold">{formatEuros(e.grossCents)}</p>
                <p className="mt-auto rounded-xl bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-700">
                  → {formatEuros(e.ngoTotalCents)} pour{" "}
                  {e.organizationSlug ? <Link href={`/associations/${e.organizationSlug}`} className="underline">{e.organizationName}</Link> : e.organizationName}
                </p>
              </Card>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default function Home() {
  const hasPhotos = HOME_PHOTOS.length > 0;
  return (
    <main className="flex flex-1 flex-col">
      <AuthLinkError />
      <section className={`relative isolate overflow-hidden px-4 ${hasPhotos ? "min-h-[34rem] bg-ink-900 sm:min-h-[40rem]" : "bg-gradient-to-b from-brand-50 to-white"}`}>
        <HeroCarousel photos={HOME_PHOTOS} />
        <div className={`relative mx-auto flex max-w-5xl flex-col items-start gap-6 py-20 ${hasPhotos ? "pb-32 text-white" : ""}`}>
          <h1 className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">
            Acheter, <span className={hasPhotos ? "text-brand-200" : "text-brand-600"}>partager</span>, soutenir.
          </h1>
          <p className={`max-w-2xl text-lg ${hasPhotos ? "text-white/90" : "text-ink-500"}`}>
            Avec {APP_NAME}, chaque achat chez un commerçant ou un artiste soutient une association. La répartition est automatique et 100 % transparente.
          </p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/bienvenue">Créer mon compte</ButtonLink>
            <ButtonLink href="/associations" variant="secondary">Découvrir les associations</ButtonLink>
          </div>
        </div>
      </section>

      <p className="mx-4 mt-6 rounded-xl bg-warning-50 sm:mx-auto px-3 py-2 text-sm text-warning-700">
        Version de développement de {APP_NAME} : aucun vrai paiement, données d’exemple uniquement.
      </p>

      <section className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 pt-12">
        <h2 className="text-center text-3xl font-extrabold tracking-tight">Les causes que vous soutenez</h2>
        <Suspense fallback={null}><Causes /></Suspense>
      </section>

      <Suspense fallback={null}><Partners /></Suspense>

      {SHOW_HOME_MAP && <Suspense fallback={null}><PartnersOnMap /></Suspense>}

      <section className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-14">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold tracking-tight">Comment ça marche ?</h2>
          <p className="mt-2 text-ink-500">Trois étapes, quel que soit votre profil.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {PATHS.map((p) => (
            <Card key={p.who} className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-2xl">{p.icon}</span>
                <h3 className="font-bold">{p.who}</h3>
              </div>
              <ol className="flex flex-col gap-3">
                {p.steps.map((s, i) => (
                  <li key={s} className="flex gap-3 text-sm text-ink-700">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">{i + 1}</span>
                    {s}
                  </li>
                ))}
              </ol>
              <ButtonLink href={p.cta.href} variant="secondary" className="mt-auto">{p.cta.label}</ButtonLink>
            </Card>
          ))}
        </div>
      </section>

      <Suspense fallback={null}><Examples /></Suspense>

      <section className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-14">
        <h2 className="text-center text-3xl font-extrabold tracking-tight">Questions fréquentes</h2>
        <div className="flex flex-col gap-3">
          {FAQ.map((f) => (
            <details key={f.q} className="group rounded-2xl border border-brand-100 bg-white px-5 py-4">
              <summary className="cursor-pointer list-none font-semibold marker:hidden">
                <span className="flex items-center justify-between gap-4">
                  {f.q}
                  <span aria-hidden="true" className="text-brand-600 transition group-open:rotate-45">+</span>
                </span>
              </summary>
              <p className="mt-3 text-sm text-ink-500">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}
