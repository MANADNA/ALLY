import Link from "next/link";
import { OrganizationAvatar } from "@/components/organizations/OrganizationCard";
import type { PublicOrganizationCard } from "@/lib/organizations/posts";

/** Carte « cause » avec photo : couverture de l’association, sinon un dégradé à ses initiales. */
export function CauseCard({ org, caption }: { org: PublicOrganizationCard; caption?: string }) {
  return (
    <Link href={`/associations/${org.slug}`} className="group block">
      <div className="overflow-hidden rounded-[var(--radius-card)] border border-brand-100 bg-white shadow-[0_4px_24px_-12px_rgba(31,79,224,0.25)] transition group-hover:-translate-y-0.5 group-hover:border-brand-300">
        <div className="relative h-28 bg-gradient-to-br from-brand-400 to-brand-700">
          {org.cover_image_url && (
            // eslint-disable-next-line @next/next/no-img-element -- photo externe choisie par l’association
            <img src={org.cover_image_url} alt="" className="absolute inset-0 h-full w-full object-cover" />
          )}
          {!org.cover_image_url && <span className="absolute right-4 bottom-1 text-6xl text-white/25" aria-hidden="true">♥</span>}
          <div className="absolute -bottom-6 left-4 rounded-xl bg-white p-1 shadow-sm"><OrganizationAvatar org={org} size={44} /></div>
        </div>
        <div className="flex flex-col gap-1 px-4 pt-8 pb-4">
          <p className="font-bold leading-tight text-ink-900">{org.name}</p>
          {caption ? <p className="text-sm font-semibold text-brand-600">{caption}</p>
            : org.description && <p className="line-clamp-2 text-sm text-ink-500">{org.description}</p>}
        </div>
      </div>
    </Link>
  );
}
