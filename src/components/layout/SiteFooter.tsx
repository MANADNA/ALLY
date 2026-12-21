import Link from "next/link";
import { APP_NAME } from "@/config/app";
import { LEGAL_DOCUMENTS } from "@/content/legal";

/** Pied de page commun : liens vers les textes juridiques. */
export function SiteFooter() {
  return (
    <footer className="border-t border-brand-100 bg-white px-4 py-6 text-sm text-ink-500 print:hidden">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p>{APP_NAME} · paiement solidaire</p>
        <nav aria-label="Informations légales" className="flex flex-wrap gap-x-4 gap-y-1">
          {LEGAL_DOCUMENTS.map((d) => (
            <Link key={d.slug} href={`/${d.slug}`} className="hover:text-brand-600 hover:underline">{d.shortTitle}</Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
