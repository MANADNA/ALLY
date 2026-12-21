import { Suspense } from "react";
import { RoleGate } from "@/components/RoleGate";
import { DashboardShell, type NavItem } from "@/components/layout/DashboardShell";

// Menu réduit au strict nécessaire (simplicité voulue, voir DECISIONS).
// Les pages Mes artistes, Associations et Impact existent toujours (liens directs) mais quittent le menu.
const NAV: NavItem[] = [
  { href: "/mon-espace", label: "Accueil", icon: "home" },
  { href: "/mon-espace/contributions", label: "Mes achats et justificatifs", icon: "bag" },
  { href: "/mon-espace/parametres", label: "Paramètres", icon: "settings" },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="p-8 text-sm text-ink-500">Vérification de l’accès…</p>}>
      <RoleGate role="customer">
        <DashboardShell title="Mon espace" nav={NAV}>{children}</DashboardShell>
      </RoleGate>
    </Suspense>
  );
}
