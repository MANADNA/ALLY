import Link from "next/link";
import { Suspense } from "react";
import { APP_NAME } from "@/config/app";
import { getSessionUser } from "@/lib/auth/session";
import { signOut } from "@/app/deconnexion/actions";

async function AccountStatus() {
  const user = await getSessionUser();
  if (!user) {
    return <Link href="/connexion" className="underline">Connexion</Link>;
  }
  return (
    <div className="flex items-center gap-3">
      <Link href="/compte" className="underline">{user.email ?? "Mon compte"}</Link>
      <form action={signOut}>
        <button type="submit" className="rounded-md border border-zinc-300 px-2 py-1 hover:bg-zinc-100">
          Se déconnecter
        </button>
      </form>
    </div>
  );
}

/** Barre du haut : nom de l'application, compte connecté et déconnexion. */
export function AccountBar() {
  return (
    <header className="flex items-center justify-between border-b border-zinc-200 px-4 py-2 text-sm">
      <Link href="/" className="font-semibold">{APP_NAME}</Link>
      <Suspense fallback={<span className="text-zinc-400">…</span>}>
        <AccountStatus />
      </Suspense>
    </header>
  );
}
