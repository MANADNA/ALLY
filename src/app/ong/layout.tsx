import { Suspense } from "react";
import { RoleGate } from "@/components/RoleGate";
import { DashboardShell, type NavItem } from "@/components/layout/DashboardShell";

// Menu des visuels validés : Accueil, Dons reçus, Projets, Impact, Preuves, Paramètres.
const NAV: NavItem[] = [
  { href: "/ong", label: "Accueil", icon: "home" },
  { href: "/ong/dons", label: "Dons reçus", icon: "heart" },
  { href: "/ong/projets", label: "Projets", icon: "folder" },
  { href: "/ong/impact", label: "Impact", icon: "star" },
  { href: "/ong/preuves", label: "Preuves", icon: "doc" },
  { href: "/ong/parametres", label: "Paramètres", icon: "settings" },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="p-8 text-sm text-ink-500">Vérification de l’accès…</p>}>
      <RoleGate role="ngo_member">
        <DashboardShell title="Espace association" nav={NAV}>{children}</DashboardShell>
      </RoleGate>
    </Suspense>
  );
}
