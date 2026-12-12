import { APP_NAME } from "@/config/app";

const SIZES = {
  sm: { icon: "h-5 w-5", text: "text-lg" },
  md: { icon: "h-7 w-7", text: "text-2xl" },
  lg: { icon: "h-12 w-12", text: "text-5xl" },
} as const;

/** Logo : cœur au trait + nom de l’application (provisoire, tiré de APP_NAME). */
export function Logo({ size = "md" }: { size?: keyof typeof SIZES }) {
  const s = SIZES[size];
  return (
    <span className="inline-flex items-center gap-2 font-extrabold tracking-tight text-brand-600">
      <svg viewBox="0 0 24 24" className={s.icon} fill="none" stroke="currentColor" strokeWidth={2.6}
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.7 3.8 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.4 0 5.6 3.2 4.4 6.6-1.7 4.8-9.2 9.4-9.2 9.4z" />
      </svg>
      <span className={s.text}>{APP_NAME}</span>
    </span>
  );
}
