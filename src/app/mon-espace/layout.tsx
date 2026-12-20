import { Suspense } from "react";
import { RoleGate } from "@/components/RoleGate";
import { DashboardShell, type NavItem } from "@/components/layout/DashboardShell";

// Menu des visuels validés : Accueil, Mes contributions, Mes artistes, Associations, Impact, Paramètres.
const NAV: NavItem[] = [
  { href: "/mon-espace", label: "Accueil", icon: "home" },
  { href: "/mon-espace/contributions", label: "Mes contributions", icon: "bag" },
  { href: "/mon-espace/artistes", label: "Mes artistes", icon: "palette" },
  { href: "/mon-espace/associations", label: "Associations", icon: "heart" },
  { href: "/mon-espace/impact", label: "Impact", icon: "star" },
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
