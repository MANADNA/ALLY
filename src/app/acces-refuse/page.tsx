import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/deconnexion/actions";
import { getSessionUser } from "@/lib/auth/session";

/** Indique avec quel email on est connecté : la cause la plus fréquente est un autre email que celui du compte. */
async function ConnectedAs() {
  const user = await getSessionUser();
  if (!user) return null;
  return (
    <div className="mt-3 rounded-xl bg-brand-50 px-4 py-3 text-sm text-ink-700">
      <p>
        Vous êtes connecté avec <strong>{user.email ?? "un compte sans email"}</strong>. Si votre espace a été créé
        avec une autre adresse, déconnectez-vous puis reconnectez-vous avec celle-ci.
      </p>
      <form action={signOut} className="mt-2">
        <button type="submit" className="font-semibold text-brand-700 underline">Se déconnecter</button>
      </form>
    </div>
  );
}

export default function AccesRefuse() {
  return (
    <main className="mx-auto max-w-md p-8">
      <h1 className="text-2xl font-semibold">Accès refusé</h1>
      <p className="mt-2 text-zinc-600">Votre compte n’a pas accès à cet espace.</p>
      <Suspense fallback={null}><ConnectedAs /></Suspense>
      <p className="mt-3 text-zinc-600">
        Pour encaisser, créez votre espace sur <Link href="/bienvenue/pro" className="underline">Devenir professionnel</Link>.
        Vos rôles sont visibles sur <Link href="/compte" className="underline">Mon compte</Link>.
      </p>
      <Link href="/" className="mt-4 inline-block underline">Retour à l’accueil</Link>
    </main>
  );
}
