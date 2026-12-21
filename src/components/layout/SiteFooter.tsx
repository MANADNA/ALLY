import Link from "next/link";
import { APP_NAME } from "@/config/app";
import { LEGAL_DOCUMENTS } from "@/content/legal";

/** Pied de page commun : nom de l’application et liens vers les textes juridiques. */
export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-cream print:hidden">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-ink-700 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p className="font-bold text-ink-900">{APP_NAME} · paiement solidaire</p>
        <nav aria-label="Informations légales" className="flex flex-wrap gap-x-6 gap-y-2">
          {LEGAL_DOCUMENTS.map((d) => (
            <Link key={d.slug} href={`/${d.slug}`} className="hover:text-ink-900 hover:underline">{d.shortTitle}</Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
