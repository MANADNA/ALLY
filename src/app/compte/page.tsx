import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { PROTECTED_AREAS, hasRole } from "@/lib/auth/roles";
import { getSessionUser } from "@/lib/auth/session";
import { PasswordForm } from "./PasswordForm";

const ROLE_LABELS: Record<string, string> = {
  professional: "Professionnel",
  customer: "Client",
  ngo_member: "Membre d’une ONG",
  admin: "Administrateur",
};

async function AccountDetails() {
  const user = await getSessionUser();
  if (!user) redirect("/connexion");
  const areas = PROTECTED_AREAS.filter((a) => hasRole(user.roles, a.role));
  return (
    <>
    <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
      <dt className="text-zinc-500">Email</dt>
      <dd>{user.email ?? "—"}</dd>
      <dt className="text-zinc-500">Rôles</dt>
      <dd>{user.roles.length ? user.roles.map((r) => ROLE_LABELS[r] ?? r).join(", ") : "Aucun rôle trouvé"}</dd>
    </dl>
    <div className="mt-6 flex flex-col gap-2">
      {areas.map((a) => (
        <Link key={a.prefix} href={a.prefix} className="rounded-xl bg-brand-600 px-4 py-2.5 text-center font-semibold text-white hover:bg-brand-700">
          {a.label}
        </Link>
      ))}
      {!hasRole(user.roles, "professional") && (
        <Link href="/bienvenue/pro" className="text-center underline">Créer mon espace professionnel</Link>
      )}
    </div>
    <section className="mt-8 border-t border-brand-100 pt-6">
      <h2 className="text-lg font-semibold">Mot de passe</h2>
      <p className="mt-1 mb-3 text-sm text-zinc-600">
        Créez un mot de passe pour vous connecter sans attendre d’email.
      </p>
      <PasswordForm />
    </section>
    </>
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
