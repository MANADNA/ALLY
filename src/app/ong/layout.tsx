import { Suspense } from "react";
import { RoleGate } from "@/components/RoleGate";
import { DashboardShell } from "@/components/layout/DashboardShell";

// Menu prévu (visuels validés) ; les pages arrivent à l’étape 8.
const NAV = [{ href: "/ong", label: "Accueil" }, { href: "/ong/paiements", label: "Paiements" }];

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="p-8 text-sm text-ink-500">Vérification de l’accès…</p>}>
      <RoleGate role="ngo_member">
        <DashboardShell title="Espace association" nav={NAV}>{children}</DashboardShell>
      </RoleGate>
    </Suspense>
  );
}
