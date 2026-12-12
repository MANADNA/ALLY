import { Suspense } from "react";
import { RoleGate } from "@/components/RoleGate";
import { DashboardShell } from "@/components/layout/DashboardShell";

// Menu des visuels validés : Accueil, Ventes, Liens de paiement, Mon engagement, Impact, Paramètres.
// Ventes, Mon engagement et Impact arrivent avec les paiements (étapes 5 à 7).
const NAV = [
  { href: "/pro", label: "Accueil" },
  { href: "/pro/liens", label: "Liens de paiement" },
  { href: "/pro/paiements", label: "Paiements" },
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
