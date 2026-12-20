import Link from "next/link";
import { LEGAL_DOCUMENTS, splitPlaceholders, type LegalDocument } from "@/content/legal";

/** Texte avec les éléments [à compléter] surlignés. */
function Text({ value }: { value: string }) {
  return (
    <>
      {splitPlaceholders(value).map((part, i) =>
        part.placeholder ? (
          <mark key={i} className="rounded bg-warning-50 px-1 text-warning-700">{part.text}</mark>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </>
  );
}

/** Mise en page commune des textes juridiques (brouillons clairement signalés). */
export function LegalPage({ doc }: { doc: LegalDocument }) {
  return (
    <main className="flex-1 bg-surface px-4 py-10">
      <article className="mx-auto flex max-w-3xl flex-col gap-6 rounded-[var(--radius-card)] border border-brand-100 bg-white p-6 sm:p-10">
        <div role="note" className="rounded-xl border border-warning-700/20 bg-warning-50 px-4 py-3 text-sm text-warning-700">
          <strong>Brouillon, sans valeur juridique à ce stade.</strong> Ce texte doit être relu et validé par un avocat avant
          l’ouverture au public. Les éléments surlignés entre crochets restent à compléter.
        </div>
        <header className="flex flex-col gap-1">
          <h1 className="text-3xl font-extrabold tracking-tight">{doc.title}</h1>
          <p className="text-sm text-ink-500">Version : {doc.version}</p>
        </header>
        {doc.intro.map((p, i) => (
          <p key={i} className="text-ink-700"><Text value={p} /></p>
        ))}
        {doc.sections.map((section) => (
          <section key={section.title} className="flex flex-col gap-3">
            <h2 className="text-lg font-bold text-ink-900">{section.title}</h2>
            {section.paragraphs?.map((p, i) => (
              <p key={i} className="leading-relaxed text-ink-700"><Text value={p} /></p>
            ))}
            {section.items && (
              <ul className="flex list-disc flex-col gap-1.5 pl-5 leading-relaxed text-ink-700">
                {section.items.map((item, i) => <li key={i}><Text value={item} /></li>)}
              </ul>
            )}
          </section>
        ))}
        <nav aria-label="Autres textes" className="flex flex-wrap gap-x-4 gap-y-1 border-t border-brand-100 pt-4 text-sm">
          {LEGAL_DOCUMENTS.filter((d) => d.slug !== doc.slug).map((d) => (
            <Link key={d.slug} href={`/${d.slug}`} className="font-semibold text-brand-600 hover:underline">{d.title}</Link>
          ))}
        </nav>
      </article>
    </main>
  );
}
