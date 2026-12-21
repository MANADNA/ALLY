import Link from "next/link";
import type { ComponentProps } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

/*
 * Boutons « Commerce de quartier » : rectangles aux coins doux, noir pour agir, contour clair pour le reste.
 * Au survol, le bouton principal passe au bleu Natisse et s'enfonce légèrement au clic.
 */
const base =
  "group inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition " +
  "active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:opacity-50 disabled:active:scale-100";
const variants: Record<Variant, string> = {
  primary: "bg-ink-900 text-cream hover:bg-brand-600",
  secondary: "border-[1.5px] border-line bg-white text-ink-900 hover:border-ink-900",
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

/** Lien discret souligné, avec une flèche qui glisse au survol. */
export function BracketLink({ className = "", children, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link className={`group inline-flex min-h-11 items-center gap-2 font-semibold text-ink-900 underline decoration-line decoration-2 underline-offset-4 hover:decoration-ink-900 ${className}`} {...props}>
      {children}
      <span aria-hidden="true" className="btn-arrow">→</span>
    </Link>
  );
}
