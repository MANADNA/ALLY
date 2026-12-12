import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";

const ROLE_LABELS: Record<string, string> = {
  professional: "Professionnel",
  customer: "Client",
  ngo_member: "Membre d’une ONG",
  admin: "Administrateur",
};

async function AccountDetails() {
  const user = await getSessionUser();
  if (!user) redirect("/connexion");
  return (
    <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
      <dt className="text-zinc-500">Email</dt>
      <dd>{user.email ?? "—"}</dd>
      <dt className="text-zinc-500">Rôles</dt>
      <dd>{user.roles.length ? user.roles.map((r) => ROLE_LABELS[r] ?? r).join(", ") : "Aucun rôle trouvé"}</dd>
    </dl>
  );
}

export default function ComptePage() {
  return (
    <main className="mx-auto max-w-md p-8">
      <h1 className="text-2xl font-semibold">Mon compte</h1>
      <Suspense fallback={<p className="mt-4 text-zinc-500">Chargement…</p>}>
        <AccountDetails />
      </Suspense>
    </main>
  );
}
