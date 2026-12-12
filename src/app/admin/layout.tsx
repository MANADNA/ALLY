import { Suspense } from "react";
import { RoleGate } from "@/components/RoleGate";
import { DashboardShell } from "@/components/layout/DashboardShell";

const NAV = [
  { href: "/admin", label: "Accueil" },
  { href: "/admin/ong", label: "Validation des ONG" },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="p-8 text-sm text-ink-500">Vérification de l’accès…</p>}>
      <RoleGate role="admin">
        <DashboardShell title="Administration" nav={NAV}>{children}</DashboardShell>
      </RoleGate>
    </Suspense>
  );
}
