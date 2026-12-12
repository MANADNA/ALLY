import type { ComponentProps } from "react";

export function Card({ className = "", ...props }: ComponentProps<"div">) {
  return (
    <div
      className={`rounded-[var(--radius-card)] border border-brand-100 bg-white p-5 shadow-[0_4px_24px_-12px_rgba(31,79,224,0.25)] ${className}`}
      {...props}
    />
  );
}

/** Tuile de chiffre clé (tableaux de bord). Les montants arrivent déjà formatés. */
export function StatTile({ value, label }: { value: string; label: string }) {
  return (
    <Card className="p-4 text-center">
      <div className="text-2xl font-bold text-ink-900">{value}</div>
      <div className="mt-1 text-xs text-ink-500">{label}</div>
    </Card>
  );
}
