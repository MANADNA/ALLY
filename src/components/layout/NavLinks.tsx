"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "./DashboardShell";
import { NavIcon } from "./NavIcon";

/** Liens du menu latéral ; l'entrée de la page ouverte est mise en avant. */
export function NavLinks({ nav }: { nav: NavItem[] }) {
  const pathname = usePathname();
  // L'entrée la plus précise gagne (« /pro/ventes » plutôt que « /pro »).
  const active = nav
    .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <nav className="flex gap-1 overflow-x-auto p-3 md:flex-col">
      {nav.map((item) => {
        const on = item.href === active;
        return (
          <Link key={item.href} href={item.href} aria-current={on ? "page" : undefined}
            className={`flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold transition ${
              on ? "bg-brand-600 text-white shadow-sm" : "text-ink-700 hover:bg-brand-50 hover:text-brand-700"}`}>
            {item.icon && <NavIcon name={item.icon} />}
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
