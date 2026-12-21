import Image from "next/image";
import { APP_NAME } from "@/config/app";

/* Trois petits téléphones dessinés en HTML : le principe en un coup d'œil (inspiré des visuels d'Arthur). */

function Phone({ children }: { children: React.ReactNode }) {
  return (
    <div aria-hidden="true" className="flex h-[26rem] w-60 flex-col gap-2.5 rounded-[2.25rem] border-8 border-ink-900 bg-white px-4 py-5 text-sm">
      {children}
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col rounded-lg border-[1.5px] border-line px-2.5 py-1.5">
      <small className="text-xs font-semibold text-ink-500">{label}</small>
      {value}
    </div>
  );
}

const fakeButton = "flex min-h-11 items-center justify-center rounded-xl text-sm font-semibold";

export function HowItWorks() {
  return (
    <ol className="grid gap-4 lg:grid-cols-3">
      <li className="relative flex flex-col items-center gap-5 rounded-3xl bg-surface p-7 pb-16">
        <div className="flex flex-col gap-1.5 self-stretch">
          <h3 className="text-2xl font-extrabold">1. Je crée mon lien</h3>
          <p className="text-ink-700">Le nom, le montant, l’association. C’est tout.</p>
        </div>
        <Phone>
          <span className="text-center font-extrabold">Nouveau lien</span>
          <Field label="Nom" value="Horizon Bleu" />
          <Field label="Montant" value="1 000 €" />
          <Field label="Association" value="Protection des océans" />
          <Field label="Part reversée" value="70 % · déjà rempli" />
          <span className="flex-1" />
          <span className={`${fakeButton} bg-ink-900 text-cream`}>Créer le lien</span>
        </Phone>
        <span className="hand absolute bottom-4 right-7 -rotate-3 text-3xl">10 secondes !</span>
      </li>

      <li className="flex flex-col items-center gap-5 rounded-3xl bg-surface p-7">
        <div className="flex flex-col gap-1.5 self-stretch">
          <h3 className="text-2xl font-extrabold">2. Je le partage</h3>
          <p className="text-ink-700">Sur Instagram, par message, ou en QR code au comptoir.</p>
        </div>
        <Phone>
          <span className="flex items-center gap-2 font-bold"><span className="h-6 w-6 rounded-full bg-sky" />mon_artiste</span>
          <Image src="/accueil/artiste-peintre.jpg" alt="" width={426} height={750} className="h-36 w-full rounded-lg object-cover" />
          <span className="leading-snug"><b>Nouvelle œuvre disponible !</b> Une partie de la vente ira à la protection des océans.</span>
          <span className="flex-1" />
          <span className={`${fakeButton} border-[1.5px] border-line`}>Acheter avec {APP_NAME}</span>
          <span className="flex items-center justify-center gap-2 text-xs font-semibold text-ink-700">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><path d="M14 14h3v3h-3zM20 14v7M14 20h3" /></svg>
            ou QR code imprimé
          </span>
        </Phone>
      </li>

      <li className="flex flex-col items-center gap-5 rounded-3xl bg-surface p-7">
        <div className="flex flex-col gap-1.5 self-stretch">
          <h3 className="text-2xl font-extrabold">3. Le client paie</h3>
          <p className="text-ink-700">Il voit la cause, peut ajouter un don. Le partage est automatique.</p>
        </div>
        <Phone>
          <span className="font-bold">Horizon Bleu</span>
          <span className="num-display text-4xl">1 000 €</span>
          <span className="rounded-lg bg-brand-50 px-2.5 py-2 text-xs leading-snug">Soutient la protection des océans · 70 % de la vente</span>
          <span className="text-xs font-semibold">Ajouter un don ? (facultatif)</span>
          <span className="flex gap-1.5">
            <span className="flex-1 rounded-lg border-[1.5px] border-ink-900 py-1.5 text-center">5 €</span>
            <span className="flex-1 rounded-lg border-[1.5px] border-ink-900 bg-ink-900 py-1.5 text-center text-cream">10 €</span>
            <span className="flex-1 rounded-lg border-[1.5px] border-ink-900 py-1.5 text-center">20 €</span>
          </span>
          <span className="flex-1" />
          <span className={`${fakeButton} bg-ink-900 text-cream`}>Payer 1 010 €</span>
          <span className="text-center text-xs text-ink-700">Paiement sécurisé par Stripe</span>
        </Phone>
      </li>
    </ol>
  );
}
