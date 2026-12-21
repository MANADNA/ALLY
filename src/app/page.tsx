import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { AuthLinkError } from "@/components/AuthLinkError";
import { ConcreteExamples } from "@/components/home/ConcreteExamples";
import { HowItWorks } from "@/components/home/HowItWorks";
import { PartnersMap } from "@/components/home/PartnersMap";
import { PartnersMarquee } from "@/components/home/PartnersMarquee";
import { Arrow, ButtonLink } from "@/components/ui/Button";
import { SHOW_HOME_MAP } from "@/config/accueil-sections";
import { APP_NAME } from "@/config/app";
import { listMapPoints } from "@/lib/home/map";
import { MAP_COLORS } from "@/lib/home/map-colors";
import { listCategories, listPublicOrganizations } from "@/lib/organizations/queries";

/*
 * Accueil « Commerce de quartier » (maquette B validée par Arthur le 21/12/2026).
 * Peu de blocs : le principe, trois étapes, deux exemples, un espace par profil, les tarifs.
 */

const ROLES = [
  {
    img: "/accueil/coiffeuse.jpg", alt: "Une coiffeuse avec une cliente", href: "/bienvenue/pro", title: "Commerçant · artiste",
    items: ["Créer un lien en 10 secondes", "Suivre ses ventes et reversements", "Télécharger ses justificatifs"],
  },
  {
    img: "/accueil/manifestation.jpg", alt: "Une marche pour la nature", href: "/bienvenue/association", title: "Association",
    items: ["Recevoir les dons automatiquement", "Suivre ses contributions", "Publier ses projets et résultats"],
  },
  {
    img: "/accueil/artiste.jpg", alt: "Une personne assise au milieu de toiles", href: "/bienvenue", title: "Particulier",
    items: ["Retrouver ses achats et ses dons", "Voir les causes soutenues", "Obtenir ses reçus fiscaux, si éligibles"],
  },
];

const PRICES = [
  { who: "Client", price: "0 €", text: `Il paie le prix affiché. Un pourboire à ${APP_NAME} lui est proposé, toujours facultatif.` },
  { who: "Association", price: "0 €", text: "Elle reçoit toute sa part, directement sur son compte." },
  { who: "Commerçant · artiste", price: "Sans abonnement", text: "Le tarif est affiché clairement avant l’inscription. Vous choisissez librement la part reversée." },
];

async function Partners() {
  const categories = await listCategories();
  const orgs = await listPublicOrganizations({ category: null, search: "", sort: "recentes" }, categories);
  if (orgs.length === 0) return null;
  return (
    <section className="flex flex-col gap-8 py-16">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-end justify-between gap-4 px-4 sm:px-8">
        <h2 className="text-4xl leading-none sm:text-5xl">Les associations partenaires</h2>
        <p className="max-w-sm text-base text-ink-700">Toutes vérifiées par notre équipe avant de recevoir le moindre euro.</p>
      </div>
      <PartnersMarquee orgs={orgs.slice(0, 30)} />
    </section>
  );
}

async function PartnersOnMap() {
  const points = await listMapPoints();
  const count = (k: "association" | "commerce") => points.filter((p) => p.kind === k).length;
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-14">
      <div className="text-center">
        <h2 className="text-4xl">Près de chez vous</h2>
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

function Hero() {
  return (
    <section className="mx-3 grid items-center overflow-hidden rounded-[1.75rem] bg-surface sm:mx-6 lg:min-h-[36rem] lg:grid-cols-2">
      <div className="rise flex flex-col items-start gap-6 px-6 py-12 sm:px-12">
        <h1 className="text-[clamp(3rem,6vw,5rem)] leading-none">Vendez.<br />Une association en profite.</h1>
        <p className="max-w-xl text-lg font-medium sm:text-xl">
          Commerçants et artistes : créez un lien de paiement en quelques secondes. À chaque vente, la part de l’association lui est versée automatiquement.
        </p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/bienvenue/pro" className="min-h-13 px-6 text-base">Créer mon lien de paiement <Arrow /></ButtonLink>
          <ButtonLink href="#etapes" variant="secondary" className="min-h-13 px-6 text-base">Voir comment ça marche</ButtonLink>
        </div>
      </div>
      <div className="relative h-[30rem] sm:h-[36rem]">
        <div aria-hidden="true" className="absolute -right-20 top-8 h-[34rem] w-[34rem] rounded-full bg-sky" />
        <Image src="/accueil/artiste-peintre.jpg" alt="Un artiste peint une tortue de mer sur une toile" width={426} height={750} priority
          className="absolute right-6 top-8 h-[26rem] w-64 rounded-3xl object-cover sm:right-14 sm:top-10 sm:h-[31rem] sm:w-96" />
        <div className="absolute bottom-8 left-4 flex w-60 -rotate-3 flex-col gap-2 rounded-2xl bg-white p-4 shadow-[0_30px_60px_-25px_rgba(30,28,28,0.45)] sm:bottom-14 sm:left-6 sm:w-64">
          <span className="text-sm font-semibold text-ink-500">Exemple · « Horizon Bleu »</span>
          <span className="num-display text-5xl">1 000 €</span>
          <span aria-hidden="true" className="flex h-2.5 overflow-hidden rounded-full">
            <span className="flex-[3] bg-ink-900" /><span className="grow-x flex-[7] bg-brand-600" />
          </span>
          <span className="text-sm font-semibold">700 € pour la protection des océans</span>
        </div>
        <span aria-hidden="true" className="hand absolute bottom-60 left-8 hidden -rotate-[8deg] text-4xl leading-none sm:block sm:bottom-72">
          l’artiste choisit<br />la part ↓
        </span>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <AuthLinkError />
      <Hero />

      <ul className="flex flex-wrap justify-center gap-x-9 gap-y-2 px-4 py-7 text-sm font-semibold text-ink-700">
        <li>Paiement sécurisé par Stripe</li>
        <li>Associations vérifiées à la main</li>
        <li>Reversement automatique, avec preuve</li>
      </ul>

      <p className="mx-4 self-center rounded-full bg-warning-50 px-4 py-2 text-sm text-warning-700">
        Version de développement de {APP_NAME} : aucun vrai paiement, données d’exemple uniquement.
      </p>

      <section id="etapes" className="mx-auto flex w-full max-w-[76rem] scroll-mt-6 flex-col gap-10 px-4 py-16 sm:px-8">
        <div className="flex flex-col gap-2">
          <h2 className="text-4xl leading-none sm:text-5xl">Comment ça marche ?</h2>
          <p className="text-lg text-ink-700">Trois étapes. Vous vendez comme d’habitude.</p>
        </div>
        <HowItWorks />
      </section>

      <section id="exemples" className="scroll-mt-6 bg-ink-900 px-4 py-16 text-cream sm:px-8 sm:py-20">
        <div className="mx-auto max-w-6xl"><ConcreteExamples /></div>
      </section>

      <section className="mx-auto flex w-full max-w-[76rem] flex-col gap-8 px-4 py-16 sm:px-8 sm:py-20">
        <div className="flex flex-col gap-2">
          <h2 className="text-4xl leading-none sm:text-5xl">Un espace simple pour chacun</h2>
          <p className="text-lg text-ink-700">Un seul écran, l’essentiel.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {ROLES.map((r) => (
            <Link key={r.title} href={r.href}
              className="group flex flex-col overflow-hidden rounded-3xl border-[1.5px] border-line bg-white transition duration-300 hover:-translate-y-1 hover:border-ink-900 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
              <Image src={r.img} alt={r.alt} width={600} height={400} className="h-48 w-full object-cover" />
              <span className="flex flex-col gap-3 p-6">
                <span className="flex justify-between text-2xl font-bold">{r.title} <span aria-hidden="true" className="btn-arrow">→</span></span>
                {r.items.map((i) => (
                  <span key={i} className="flex gap-2.5"><span aria-hidden="true" className="font-extrabold text-brand-600">✓</span>{i}</span>
                ))}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <Suspense fallback={null}><Partners /></Suspense>

      {SHOW_HOME_MAP && <Suspense fallback={null}><PartnersOnMap /></Suspense>}

      <section id="prix" className="scroll-mt-6 bg-surface px-4 py-16 sm:px-8 sm:py-20">
        <div className="mx-auto flex max-w-6xl flex-col gap-8">
          <div className="flex flex-col gap-2">
            <h2 className="text-4xl leading-none sm:text-5xl">Combien ça coûte ?</h2>
            <p className="text-lg text-ink-700">Des prix clairs, affichés avant chaque paiement.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {PRICES.map((p) => (
              <div key={p.who} className="flex flex-col gap-2.5 rounded-2xl bg-white p-7">
                <p className="text-xl font-bold">{p.who}</p>
                <p className="num-display text-5xl">{p.price}</p>
                <p className="text-ink-700">{p.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
