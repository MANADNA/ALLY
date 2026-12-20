/** Titre de page des espaces : surtitre, titre, phrase d'aide et actions à droite. */
export function PageHeader({ eyebrow, title, intro, children }: {
  eyebrow?: string; title: string; intro?: React.ReactNode; children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-1">
        {eyebrow && <p className="text-sm font-semibold text-brand-600">{eyebrow}</p>}
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
        {intro && <p className="max-w-2xl text-sm text-ink-500">{intro}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

/** État vide soigné : icône cœur, phrase claire, action facultative. */
export function EmptyState({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[var(--radius-card)] border border-dashed border-brand-200 bg-white px-6 py-10 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-brand-50 text-xl text-brand-600" aria-hidden="true">♥</span>
      <p className="font-bold text-ink-900">{title}</p>
      <p className="max-w-md text-sm text-ink-500">{text}</p>
      {children}
    </div>
  );
}
