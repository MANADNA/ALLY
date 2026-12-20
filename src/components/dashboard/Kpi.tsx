import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";

/** Chiffre clé d’un tableau de bord, avec pictogramme. Les valeurs arrivent déjà formatées. */
export function Kpi({ value, label, hint, icon }: { value: string; label: string; hint?: string; icon: ReactNode }) {
  return (
    <Card className="flex flex-col items-start gap-2 p-4 sm:flex-row sm:items-center sm:gap-4">
      <span className="flex size-9 shrink-0 sm:size-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-600" aria-hidden="true">{icon}</span>
      <div className="min-w-0">
        <div className="truncate text-xl font-extrabold sm:text-2xl tracking-tight text-ink-900">{value}</div>
        <div className="text-xs font-medium text-ink-500">{label}</div>
        {hint && <div className="text-[11px] text-ink-300">{hint}</div>}
      </div>
    </Card>
  );
}

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Pictogrammes au trait, dans l’esprit du logo. */
export const Icons = {
  heart: <svg viewBox="0 0 24 24" className="size-5" {...stroke}><path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.7 3.8 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.4 0 5.6 3.2 4.4 6.6-1.7 4.8-9.2 9.4-9.2 9.4z" /></svg>,
  people: <svg viewBox="0 0 24 24" className="size-5" {...stroke}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" /><path d="M16 4.8a3.3 3.3 0 0 1 0 6.4M18 14.8c1.8.7 3 2.4 3.5 5.2" /></svg>,
  bag: <svg viewBox="0 0 24 24" className="size-5" {...stroke}><path d="M5 8h14l-1 12H6L5 8z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>,
  calendar: <svg viewBox="0 0 24 24" className="size-5" {...stroke}><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>,
  hand: <svg viewBox="0 0 24 24" className="size-5" {...stroke}><path d="M3 14h4l5 3h5a2 2 0 0 0 0-4h-4" /><path d="M7 20l2-1h7l5-5a1.7 1.7 0 0 0-2.4-2.4L16 14" /><path d="M14.5 4.5c.7-1 2.4-1 3 .3.6-1.3 2.3-1.3 3 0 .5 1.3-.4 2.6-3 4.2-2.6-1.6-3.6-2.9-3-4.5z" /></svg>,
  palette: <svg viewBox="0 0 24 24" className="size-5" {...stroke}><path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 1.6-2.2-.5-1.4.4-2.8 1.9-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10z" /><circle cx="7.5" cy="11" r="1" /><circle cx="10.5" cy="7" r="1" /><circle cx="15" cy="7.5" r="1" /></svg>,
  doc: <svg viewBox="0 0 24 24" className="size-5" {...stroke}><path d="M7 3h7l5 5v13H7z" /><path d="M14 3v5h5M10 13h6M10 17h6" /></svg>,
  spark: <svg viewBox="0 0 24 24" className="size-5" {...stroke}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" /></svg>,
};
