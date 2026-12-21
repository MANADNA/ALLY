import Link from "next/link";
import { APP_NAME } from "@/config/app";
import { LEGAL_DOCUMENTS } from "@/content/legal";

/** Pied de page commun : liens vers les textes juridiques, et le nom de l’application en très grand. */
export function SiteFooter() {
  return (
    <footer className="overflow-hidden bg-ink-900 text-cream print:hidden">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 pt-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p className="label-mono">[ {APP_NAME} · paiement solidaire ]</p>
        <nav aria-label="Informations légales" className="flex flex-wrap gap-x-6 gap-y-2">
          {LEGAL_DOCUMENTS.map((d) => (
            <Link key={d.slug} href={`/${d.slug}`} className="label-mono hover:text-citron">{d.shortTitle}</Link>
          ))}
        </nav>
      </div>
      <p aria-hidden="true" className="num-display select-none pb-4 pt-6 text-center text-[clamp(6rem,22vw,20rem)] uppercase text-citron">
        {APP_NAME}
      </p>
    </footer>
  );
}
