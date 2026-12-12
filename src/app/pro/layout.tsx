import { Suspense } from "react";
import { RoleGate } from "@/components/RoleGate";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="p-8 text-sm text-zinc-500">Vérification de l’accès…</p>}>
      <RoleGate role="professional">{children}</RoleGate>
    </Suspense>
  );
}
