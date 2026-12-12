import Link from "next/link";

export interface NavItem {
  href: string;
  label: string;
}

/** Mise en page des espaces (admin, pro, ONG, particulier) : menu latéral + contenu. */
export function DashboardShell({ title, nav, children }: { title: string; nav: NavItem[]; children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col bg-surface md:flex-row">
      <aside className="border-b border-brand-100 bg-white md:w-60 md:border-r md:border-b-0">
        <p className="px-5 pt-5 text-xs font-bold uppercase tracking-wider text-ink-500">{title}</p>
        <nav className="flex gap-1 overflow-x-auto p-3 md:flex-col">
          {nav.map((item) => (
            <Link key={item.href} href={item.href}
              className="whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold text-ink-700 hover:bg-brand-50 hover:text-brand-700">
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="flex-1 p-4 md:p-8">{children}</div>
    </div>
  );
}
