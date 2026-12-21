"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import type { HomePhoto } from "@/config/accueil";

const DELAY_MS = 6000;

/** Diaporama plein écran en fondu. S'arrête si la personne préfère réduire les animations. */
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
        <Image key={p.src} src={p.src} alt={p.alt} fill sizes="100vw" preload={i === 0}
          className={`object-cover transition-opacity duration-1000 ${i === index ? "opacity-100" : "opacity-0"}`} />
      ))}
      <div className="absolute inset-0 bg-gradient-to-r from-ink-900/80 via-ink-900/45 to-ink-900/10" />
      <p aria-live="polite" className="absolute bottom-6 left-4 hidden sm:block max-w-xs rounded-2xl bg-white/95 px-4 py-3 text-sm font-semibold text-ink-900 shadow-lg sm:left-8">
        {current.caption}
      </p>
      {photos.length > 1 && (
        <div className="absolute bottom-8 right-4 flex gap-2 sm:right-8">
          {photos.map((p, i) => (
            <button key={p.src} type="button" onClick={() => setIndex(i)} aria-label={`Photo ${i + 1}`}
              aria-current={i === index ? "true" : undefined}
              className={`h-2.5 rounded-full transition-all ${i === index ? "w-6 bg-white" : "w-2.5 bg-white/60 hover:bg-white"}`} />
          ))}
        </div>
      )}
    </div>
  );
}
