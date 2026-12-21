import { Card } from "@/components/ui/Card";

/** Cadre commun des écrans du parcours d'inscription : une seule chose à faire par écran. */
export function OnboardingFrame({ title, subtitle, steps, current, children }: {
  title: string; subtitle?: string; steps?: string[]; current?: number; children: React.ReactNode;
}) {
  return (
    <main className="flex flex-1 justify-center bg-surface px-4 py-10">
      <div className="flex w-full max-w-xl flex-col gap-6">
        {steps && current !== undefined && <Steps steps={steps} current={current} />}
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-2 text-ink-500">{subtitle}</p>}
        </div>
        {children}
      </div>
    </main>
  );
}

/** Étapes numérotées ; current commence à 0. */
export function Steps({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="flex items-center gap-2 text-xs font-semibold" aria-label="Étapes">
      {steps.map((s, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={s} className="flex flex-1 items-center gap-2" aria-current={active ? "step" : undefined}>
            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
              done ? "bg-success-600 text-white" : active ? "bg-brand-600 text-white" : "bg-brand-50 text-brand-700"}`}>
              {done ? "✓" : i + 1}
            </span>
            <span className={`hidden sm:inline ${active ? "text-ink-900" : "text-ink-500"}`}>{s}</span>
            {i < steps.length - 1 && <span className="h-px flex-1 bg-brand-100" />}
          </li>
        );
      })}
    </ol>
  );
}

export function StepCard({ children }: { children: React.ReactNode }) {
  return <Card className="flex flex-col gap-4 p-6">{children}</Card>;
}

/** Ce que Stripe va demander, en clair. */
export function StripeChecklist({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-col gap-2 text-sm text-ink-700">
      {items.map((i) => (
        <li key={i} className="flex gap-2"><span className="text-brand-600">✓</span>{i}</li>
      ))}
    </ul>
  );
}
