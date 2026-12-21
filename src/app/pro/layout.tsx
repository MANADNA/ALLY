import { Suspense } from "react";
import { RoleGate } from "@/components/RoleGate";
import { DashboardShell, type NavItem } from "@/components/layout/DashboardShell";

// Menu réduit au strict nécessaire (simplicité voulue, voir DECISIONS).
// Mon engagement, Impact et le compte Stripe restent accessibles depuis Paramètres.
const NAV: NavItem[] = [
  { href: "/pro", label: "Accueil", icon: "home" },
  { href: "/pro/liens", label: "Mes liens", icon: "link" },
  { href: "/pro/ventes", label: "Ventes", icon: "chart" },
  { href: "/pro/parametres", label: "Paramètres", icon: "settings" },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="p-8 text-sm text-ink-500">Vérification de l’accès…</p>}>
      <RoleGate role="professional">
        <DashboardShell title="Espace professionnel" nav={NAV}>{children}</DashboardShell>
      </RoleGate>
    </Suspense>
  );
}
