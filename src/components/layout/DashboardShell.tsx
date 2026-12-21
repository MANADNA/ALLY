import type { IconName } from "./NavIcon";
import { NavLinks } from "./NavLinks";

export interface NavItem {
  href: string;
  label: string;
  icon?: IconName;
}

/** Mise en page des espaces (admin, pro, ONG, particulier) : menu latéral + contenu. */
export function DashboardShell({ title, nav, children }: { title: string; nav: NavItem[]; children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col bg-surface md:flex-row print:bg-white">
      <aside className="border-b border-brand-100 bg-white md:w-60 md:border-r md:border-b-0 print:hidden">
        <p className="px-5 pt-5 text-xs font-bold uppercase tracking-wider text-ink-500">{title}</p>
        <NavLinks nav={nav} />
      </aside>
      <div className="min-w-0 flex-1 p-4 md:p-8 print:p-0">{children}</div>
    </div>
  );
}
