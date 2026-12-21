"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import type { HomePhoto } from "@/config/accueil";

const DELAY_MS = 6000;

/**
 * Photos de l'accueil, en fondu, dans une grande carte arrondie (style « Lagon »).
 * Le parent fixe la taille. S'arrête si la personne préfère réduire les animations.
 */
export function HeroCarousel({ photos }: { photos: HomePhoto[] }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (photos.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % photos.length), DELAY_MS);
    return () => clearInterval(timer);
  }, [photos.length]);

  if (photos.length === 0) return null;
  const current = photos[index];

  return (
    <div className="absolute inset-0" aria-roledescription="diaporama">
      {photos.map((p, i) => (
        <Image key={p.src} src={p.src} alt={p.alt} fill sizes="(min-width: 1024px) 40vw, 100vw" preload={i === 0}
          className={`object-cover transition-opacity duration-1000 ${i === index ? "opacity-100" : "opacity-0"}`} />
      ))}
      <p aria-live="polite" className="label-mono absolute bottom-4 left-4 right-4 rounded-2xl bg-cream px-4 py-3 text-ink-900">
        [ {current.caption} ]
      </p>
      {photos.length > 1 && (
        <div className="absolute right-4 top-4 flex gap-2 rounded-full bg-ink-900/40 px-3 py-2">
          {photos.map((p, i) => (
            <button key={p.src} type="button" onClick={() => setIndex(i)} aria-label={`Photo ${i + 1}`}
              aria-current={i === index ? "true" : undefined}
              className={`h-2.5 rounded-full transition-all ${i === index ? "w-6 bg-cream" : "w-2.5 bg-cream/60 hover:bg-cream"}`} />
          ))}
        </div>
      )}
    </div>
  );
}
