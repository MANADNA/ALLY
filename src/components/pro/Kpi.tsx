import { NavIcon, type IconName } from "@/components/layout/NavIcon";
import { Card } from "@/components/ui/Card";

/** Chiffre clé du tableau de bord : icône, valeur mise en avant, libellé et précision facultative. */
export function Kpi({ icon, value, label, hint, highlight = false }: {
  icon: IconName; value: string; label: string; hint?: string; highlight?: boolean;
}) {
  return (
    <Card className={`flex flex-col gap-3 p-4 sm:p-5 ${highlight ? "border-brand-600! bg-brand-600! text-white" : ""}`}>
      <span className={`flex size-10 items-center justify-center rounded-2xl ${highlight ? "bg-white/15 text-white" : "bg-brand-50 text-brand-600"}`}>
        <NavIcon name={icon} className="h-5 w-5" />
      </span>
      <div>
        <div className={`text-xl font-extrabold tracking-tight tabular-nums sm:text-2xl ${highlight ? "text-white" : "text-ink-900"}`}>{value}</div>
        <div className={`mt-0.5 text-sm font-semibold ${highlight ? "text-white/90" : "text-ink-700"}`}>{label}</div>
        {hint && <div className={`mt-1 text-xs ${highlight ? "text-white/75" : "text-ink-500"}`}>{hint}</div>}
      </div>
    </Card>
  );
}
