"use client";

import Image from "next/image";
import { useState } from "react";
import { formatCents } from "@/lib/money/parse";
import { computeSplit, type SplitInput } from "@/lib/split";

/*
 * Deux exemples concrets, tirés des visuels d'Arthur. Les montants sont calculés par la vraie
 * logique de répartition (centimes entiers), jamais écrits à la main.
 */
interface Example {
  tab: string;
  img: string;
  alt: string;
  who: string;
  story: string;
  seller: string;
  itemLabel: string;
  donationLabel: string;
  input: SplitInput;
}

const EXAMPLES: Example[] = [
  {
    tab: "Artiste en ligne",
    img: "/accueil/artiste-peintre.jpg",
    alt: "Un artiste peint une tortue de mer sur une toile",
    who: "Un artiste vend un tableau sur Instagram.",
    story: "Il reverse 70 % à une association de protection des océans. L’acheteur ajoute un don de 10 €.",
    seller: "l’artiste",
    itemLabel: "Œuvre",
    donationLabel: "Don de l’acheteur",
    input: { professionalType: "artist", priceCents: 100_000, ngoShareBps: 7_000, freeDonationCents: 1_000 },
  },
  {
    tab: "Commerçant en magasin",
    img: "/accueil/coiffeuse.jpg",
    alt: "Une coiffeuse s’occupe d’une cliente",
    who: "Une coiffeuse soutient une association contre le cancer.",
    story: "Sa cliente scanne le QR code au comptoir, ajoute 3 € de don, et la coiffeuse reverse 5 %.",
    seller: "la coiffeuse",
    itemLabel: "Prestation",
    donationLabel: "Don de la cliente",
    input: { professionalType: "merchant", priceCents: 4_000, ngoShareBps: 500, freeDonationCents: 300 },
  },
];

export function ConcreteExamples() {
  const [index, setIndex] = useState(0);
  const ex = EXAMPLES[index];
  const split = computeSplit(ex.input);
  const pct = new Intl.NumberFormat("fr-FR").format(ex.input.ngoShareBps / 100);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <h2 className="text-4xl leading-none sm:text-5xl">Deux exemples concrets</h2>
        <div role="tablist" aria-label="Exemples" className="flex flex-wrap gap-2.5">
          {EXAMPLES.map((e, i) => (
            <button key={e.tab} type="button" role="tab" aria-selected={i === index} onClick={() => setIndex(i)}
              className={`min-h-12 rounded-full border-[1.5px] border-cream px-5 font-semibold transition active:scale-[0.97] ${i === index ? "bg-cream text-ink-900" : "text-cream hover:bg-cream/10"}`}>
              {e.tab}
            </button>
          ))}
        </div>
      </div>
      <div role="tabpanel" className="grid gap-4 lg:grid-cols-2">
        <div className="relative min-h-96 overflow-hidden rounded-3xl">
          <Image key={ex.img} src={ex.img} alt={ex.alt} fill sizes="(min-width: 1024px) 600px, 100vw" className="rise object-cover" />
          <p className="absolute inset-x-4 bottom-4 rounded-2xl bg-cream px-5 py-4 leading-relaxed text-ink-900">
            <b>{ex.who}</b><br />{ex.story}
          </p>
        </div>
        <div className="relative flex flex-col gap-1 rounded-3xl bg-cream p-6 text-ink-900 sm:p-8">
          <p className="mb-2 text-xl font-bold">Le ticket</p>
          <span className="hand absolute right-6 top-5 rotate-3 text-3xl">tout est automatique</span>
          <dl className="text-lg">
            {[
              [ex.itemLabel, formatCents(split.priceCents)],
              [ex.donationLabel, `+ ${formatCents(split.freeDonationCents)}`],
              [`dont ${pct} % pour l’association`, formatCents(split.ngoShareCents)],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3 border-b border-line py-2.5"><dt>{label}</dt><dd className="font-bold">{value}</dd></div>
            ))}
            <div className="mt-3 flex justify-between gap-3 rounded-xl bg-ink-900 px-4 py-3.5 text-cream">
              <dt>Total payé par le client</dt><dd className="font-bold">{formatCents(split.grossCents)}</dd>
            </div>
          </dl>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-brand-50 p-4">
              <p className="font-semibold">Pour l’association</p>
              <p className="num-display mt-1 text-[clamp(1.75rem,4vw,2.5rem)] text-brand-600">{formatCents(split.ngoTotalCents)}</p>
            </div>
            <div className="rounded-2xl bg-surface p-4">
              <p className="font-semibold">Pour {ex.seller}</p>
              <p className="num-display mt-1 text-[clamp(1.75rem,4vw,2.5rem)]">{formatCents(split.professionalNetCents)}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
