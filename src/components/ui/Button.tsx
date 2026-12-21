import Link from "next/link";
import type { ComponentProps } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

/*
 * Boutons « Lagon » : pilules arrondies, une seule couleur pour agir (le bleu).
 * Au survol, le bouton principal fonce et s'enfonce légèrement au clic.
 */
const base =
  "group inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition " +
  "active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:opacity-50 disabled:active:scale-100";
const variants: Record<Variant, string> = {
  primary: "bg-brand-600 text-white hover:bg-ink-900",
  secondary: "border-[1.5px] border-ink-900 bg-transparent text-ink-900 hover:bg-citron",
  ghost: "text-ink-700 hover:bg-ink-900/5",
  danger: "border-[1.5px] border-danger-700/40 bg-white text-danger-700 hover:bg-danger-50",
};

export function buttonClass(variant: Variant = "primary", extra = "") {
  return `${base} ${variants[variant]} ${extra}`;
}

export function Button({ variant = "primary", className = "", ...props }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={buttonClass(variant, className)} {...props} />;
}

export function ButtonLink({ variant = "primary", className = "", ...props }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={buttonClass(variant, className)} {...props} />;
}

/** Flèche qui glisse au survol du bouton (à placer dans un Button ou ButtonLink). */
export function Arrow() {
  return <span aria-hidden="true" className="btn-arrow">→</span>;
}

/** Lien discret façon rétro : ( Voir les associations ). Les parenthèses s'écartent au survol. */
export function BracketLink({ className = "", children, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link className={`group label-mono inline-flex min-h-11 items-center gap-2 text-ink-900 hover:text-brand-600 ${className}`} {...props}>
      <span aria-hidden="true" className="bracket-l">(</span>
      {children}
      <span aria-hidden="true" className="bracket-r">)</span>
    </Link>
  );
}
