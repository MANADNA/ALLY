import Link from "next/link";
import { Suspense } from "react";
import { AuthLinkError } from "@/components/AuthLinkError";
import { HeroCarousel } from "@/components/home/HeroCarousel";
import { PartnersMap } from "@/components/home/PartnersMap";
import { PartnersMarquee } from "@/components/home/PartnersMarquee";
import { Arrow, BracketLink, ButtonLink } from "@/components/ui/Button";
import { HOME_PHOTOS } from "@/config/accueil";
import { SHOW_HOME_MAP } from "@/config/accueil-sections";
import { APP_NAME } from "@/config/app";
import { listMapPoints } from "@/lib/home/map";
import { MAP_COLORS } from "@/lib/home/map-colors";
import { listPaymentExamples } from "@/lib/home/queries";
import { listCategories, listPublicOrganizations } from "@/lib/organizations/queries";
import { formatEuros } from "@/lib/split/split";

/** Les trois profils : un clic, et on guide la personne. */
const ROLES = [
  {
    tag: "( 01 ) Client",
    title: "J’achète et je soutiens",
    text: "Choisissez une cause et découvrez les associations vérifiées qui la portent.",
    cta: { href: "/associations", label: "Voir les associations" },
  },
  {
    tag: "( 02 ) Commerçant · artiste",
    title: "Je vends et je partage",
    text: "Un lien ou un QR code : vous choisissez l’association et la part que vous lui reversez.",
    cta: { href: "/bienvenue/pro", label: "Créer mon lien" },
  },
  {
    tag: "( 03 ) Association",
    title: "Je reçois des dons",
    text: "Inscription en quelques minutes, puis vérification par notre équipe.",
    cta: { href: "/bienvenue/association", label: "Inscrire mon association" },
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
    <section className="flex flex-col gap-8 py-20">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-end justify-between gap-4 px-4 sm:px-8">
        <h2 className="text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">Les associations <span className="accent-serif text-brand-600">partenaires</span></h2>
        <p className="max-w-sm text-base text-ink-700">Toutes vérifiées par notre équipe avant de recevoir le moindre euro.</p>
      </div>
      <PartnersMarquee orgs={orgs.slice(0, 30)} />
    </section>
  );
}

/** Bandeau vert citron des causes, qui défile en continu (s'arrête au survol). */
async function Causes() {
  const categories = await listCategories();
  if (categories.length === 0) return null;
  const item = (c: (typeof categories)[number], key: string, hidden: boolean) => (
    <li key={key} aria-hidden={hidden || undefined} className="pr-10">
      <Link href={`/associations?cause=${c.slug}`} tabIndex={hidden ? -1 : undefined}
        className="label-mono whitespace-nowrap text-base text-ink-900 hover:underline hover:underline-offset-4">
        ( {c.name} ) ✱
      </Link>
    </li>
  );
  return (
    <nav aria-label="Causes" className="marquee group overflow-hidden border-y-[1.5px] border-ink-900 bg-citron py-4">
      <ul className="marquee-track flex w-max group-hover:[animation-play-state:paused]">
        {categories.map((c, i) => item(c, `a${i}`, false))}
        {categories.map((c, i) => item(c, `b${i}`, true))}
      </ul>
    </nav>
  );
}

async function PartnersOnMap() {
  const points = await listMapPoints();
  const count = (k: "association" | "commerce") => points.filter((p) => p.kind === k).length;
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-14">
      <div className="text-center">
        <h2 className="text-4xl font-semibold tracking-[-0.04em]">Près de chez vous</h2>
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

/** Derniers paiements réels, présentés comme des tickets de caisse. */
async function Examples() {
  const examples = await listPaymentExamples(4);
  if (examples.length === 0) return null;
  const tilt = ["-rotate-1", "rotate-1", "-rotate-[0.5deg]", "rotate-[1.5deg]"];
  return (
    <section className="bg-ink-900 px-4 py-20 text-cream sm:px-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-4xl font-semibold tracking-[-0.04em] sm:text-6xl">Ce que ça donne, <span className="accent-serif text-citron">en vrai.</span></h2>
          <p className="max-w-xs text-base">Les derniers paiements sur {APP_NAME}. Les clients restent anonymes.</p>
        </div>
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {examples.map((e, i) => (
            <li key={e.id} className={`flex flex-col gap-3 rounded-2xl bg-cream p-5 text-ink-900 transition hover:rotate-0 ${tilt[i % tilt.length]}`}>
              <div className="flex justify-between gap-2 text-xs"><span className="label-mono text-xs">[ Ticket ]</span><span className="label-mono truncate text-xs">{e.professionalName}</span></div>
              <p className="num-display text-6xl">{formatEuros(e.grossCents)}</p>
              <div className="flex flex-col gap-1 border-t-[1.5px] border-dashed border-ink-900 pt-3">
                <span className="label-mono text-xs">Reversé à</span>
                {e.organizationSlug
                  ? <Link href={`/associations/${e.organizationSlug}`} className="font-semibold hover:underline">{e.organizationName}</Link>
                  : <span className="font-semibold">{e.organizationName}</span>}
                <span className="text-2xl font-bold text-brand-600">+ {formatEuros(e.ngoTotalCents)}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Badge rond qui tourne lentement autour d'un cœur. */
function TransparencyBadge() {
  return (
    <svg viewBox="0 0 150 150" role="img" aria-label="100 % transparent, au centime près"
      className="spin-slow absolute -left-6 -top-8 h-28 w-28 sm:-left-10 sm:-top-10 sm:h-36 sm:w-36">
      <circle cx="75" cy="75" r="74" className="fill-citron" />
      <path id="badge-cercle" d="M75 75 m-52 0 a52 52 0 1 1 104 0 a52 52 0 1 1 -104 0" fill="none" />
      <text className="fill-ink-900 font-mono text-[12px] uppercase tracking-[1.5px]">
        <textPath href="#badge-cercle">100 % transparent ✱ au centime près ✱ </textPath>
      </text>
      <path d="M75 92s-15-9.4-15-21.4a8.6 8.6 0 0 1 15-5.6 8.6 8.6 0 0 1 15 5.6C90 82.6 75 92 75 92z" className="fill-ink-900" />
    </svg>
  );
}

export default function Home() {
  const hasPhotos = HOME_PHOTOS.length > 0;
  return (
    <main className="flex flex-1 flex-col">
      <AuthLinkError />
      <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 pb-20 pt-10 sm:px-8 lg:grid-cols-[1.1fr_1fr]">
        <div className="rise flex flex-col items-start gap-7">
          <span className="label-mono">( Paiement solidaire )</span>
          <h1 className="text-[clamp(3.25rem,7vw,6.5rem)] font-semibold leading-[0.95] tracking-[-0.045em]">
            Acheter, partager, <span className="accent-serif text-brand-600">soutenir.</span>
          </h1>
          <p className="max-w-xl text-lg text-ink-700">
            Avec {APP_NAME}, chaque achat chez un commerçant ou un artiste reverse une part à une association. Automatiquement, et au centime près.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <ButtonLink href="/bienvenue" className="min-h-13 px-7 text-base">Créer mon compte <Arrow /></ButtonLink>
            <BracketLink href="/associations">Découvrir les associations</BracketLink>
          </div>
        </div>
        <div className="relative">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-surface">
            {hasPhotos && <HeroCarousel photos={HOME_PHOTOS} />}
          </div>
          <TransparencyBadge />
        </div>
      </section>

      <Suspense fallback={null}><Causes /></Suspense>

      <p className="mx-4 mt-8 self-center rounded-full bg-warning-50 px-4 py-2 text-sm text-warning-700">
        Version de développement de {APP_NAME} : aucun vrai paiement, données d’exemple uniquement.
      </p>

      <section className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-20 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-4xl font-semibold tracking-[-0.04em] sm:text-6xl">Vous êtes <span className="accent-serif text-brand-600">qui</span>, aujourd’hui ?</h2>
          <span className="label-mono">Un clic, et on vous guide</span>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {ROLES.map((r) => (
            <Link key={r.tag} href={r.cta.href}
              className="group flex min-h-72 flex-col justify-between gap-6 rounded-[2rem] border-[1.5px] border-ink-900 bg-white p-7 transition duration-300 hover:-translate-y-1.5 hover:bg-citron motion-reduce:transition-none motion-reduce:hover:translate-y-0">
              <span className="label-mono">{r.tag}</span>
              <span className="flex flex-col gap-3">
                <span className="text-3xl font-semibold leading-tight tracking-[-0.035em]">{r.title}</span>
                <span className="text-base text-ink-700">{r.text}</span>
              </span>
              <span className="flex items-center justify-between font-semibold">
                {r.cta.label}
                <span aria-hidden="true" className="flex h-11 w-11 items-center justify-center rounded-full bg-ink-900 text-cream"><span className="btn-arrow">→</span></span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <Suspense fallback={null}><Examples /></Suspense>

      <Suspense fallback={null}><Partners /></Suspense>

      {SHOW_HOME_MAP && <Suspense fallback={null}><PartnersOnMap /></Suspense>}

      <section className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 pb-20 pt-4 sm:px-8">
        <h2 className="text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">Questions <span className="accent-serif text-brand-600">fréquentes</span></h2>
        <div className="border-b-[1.5px] border-ink-900">
          {FAQ.map((f) => (
            <details key={f.q} className="group border-t-[1.5px] border-ink-900">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 text-xl font-semibold marker:hidden">
                {f.q}
                <span aria-hidden="true" className="w-11 text-center text-3xl font-normal transition group-open:rotate-45 motion-reduce:transition-none">+</span>
              </summary>
              <p className="max-w-2xl pb-6 text-lg text-ink-700">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}
