import { Suspense } from "react";
import { RoleGate } from "@/components/RoleGate";
import { DashboardShell, type NavItem } from "@/components/layout/DashboardShell";

// Menu des visuels validés : Accueil, Ventes, Liens de paiement, Mon engagement, Impact, Paramètres.
// Le compte Stripe (/pro/paiements) est accessible depuis Paramètres et depuis l'accueil.
const NAV: NavItem[] = [
  { href: "/pro", label: "Accueil", icon: "home" },
  { href: "/pro/ventes", label: "Ventes", icon: "chart" },
  { href: "/pro/liens", label: "Liens de paiement", icon: "link" },
  { href: "/pro/engagement", label: "Mon engagement", icon: "heart" },
  { href: "/pro/impact", label: "Impact", icon: "star" },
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
