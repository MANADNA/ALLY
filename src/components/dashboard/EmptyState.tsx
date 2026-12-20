import type { ReactNode } from "react";

/** Message d’attente quand une liste est vide : explique quoi faire, jamais une page blanche. */
export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-[var(--radius-card)] border border-dashed border-brand-200 bg-white/60 px-6 py-10 text-center">
      <span className="text-3xl text-brand-300" aria-hidden="true">♥</span>
      <p className="font-bold text-ink-900">{title}</p>
      {children && <div className="max-w-md text-sm text-ink-500">{children}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** Titre de section avec lien facultatif à droite. */
export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <h2 className="text-lg font-bold text-ink-900">{children}</h2>
      {aside && <div className="text-sm font-semibold text-brand-600">{aside}</div>}
    </div>
  );
}
