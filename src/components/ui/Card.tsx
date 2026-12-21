import type { ComponentProps } from "react";

export function Card({ className = "", ...props }: ComponentProps<"div">) {
  return (
    <div
      className={`rounded-[var(--radius-card)] border-[1.5px] border-ink-900/10 bg-white p-5 ${className}`}
      {...props}
    />
  );
}

/** Tuile de chiffre clé (tableaux de bord). Les montants arrivent déjà formatés. */
export function StatTile({ value, label }: { value: string; label: string }) {
  return (
    <Card className="p-4 text-center">
      <div className="num-display text-4xl text-ink-900">{value}</div>
      <div className="mt-2 text-xs font-medium text-ink-700">{label}</div>
    </Card>
  );
}
