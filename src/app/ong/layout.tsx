import { Suspense } from "react";
import { RoleGate } from "@/components/RoleGate";
import { DashboardShell, type NavItem } from "@/components/layout/DashboardShell";

// Menu réduit au strict nécessaire (simplicité voulue, voir DECISIONS) : les dons, la fiche, les documents, les paiements.
// Projets, actualités et preuves de reversement restent accessibles depuis « Ma fiche », sans encombrer le menu.
const NAV: NavItem[] = [
  { href: "/ong", label: "Mes dons", icon: "heart" },
  { href: "/ong/parametres", label: "Ma fiche", icon: "doc" },
  { href: "/ong/documents", label: "Documents", icon: "folder" },
  { href: "/ong/paiements", label: "Paiements", icon: "card" },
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
