import Link from "next/link";
import { OrganizationAvatar } from "@/components/organizations/OrganizationCard";
import type { OrganizationSummary } from "@/lib/organizations/queries";

/** Bandeau défilant des associations vérifiées. Il s'arrête au survol et si l'on préfère réduire les animations. */
export function PartnersMarquee({ orgs }: { orgs: OrganizationSummary[] }) {
  if (orgs.length === 0) return null;
  // Assez d'éléments pour remplir la largeur, puis la même suite deux fois pour une boucle sans à-coup.
  const base = Array.from({ length: Math.max(1, Math.ceil(8 / orgs.length)) }, () => orgs).flat();
  const item = (o: OrganizationSummary, key: string, hidden: boolean) => (
    <li key={key} aria-hidden={hidden || undefined} className="pr-4">
      <Link href={`/associations/${o.slug}`} tabIndex={hidden ? -1 : undefined}
        className="flex items-center gap-3 rounded-full border border-brand-100 bg-white py-2 pl-2 pr-5 text-sm font-semibold text-ink-700 transition hover:border-brand-300">
        <OrganizationAvatar org={o} size={36} />
        <span className="whitespace-nowrap">{o.name}</span>
      </Link>
    </li>
  );
  return (
    <div className="marquee group relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
      <ul className="marquee-track flex w-max py-2 group-hover:[animation-play-state:paused]">
        {base.map((o, i) => item(o, `a${i}`, i >= orgs.length))}
        {base.map((o, i) => item(o, `b${i}`, true))}
      </ul>
    </div>
  );
}
