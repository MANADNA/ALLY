import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/ui/Logo";
import { getSessionUser } from "@/lib/auth/session";
import { signOut } from "@/app/deconnexion/actions";

async function AccountStatus() {
  const user = await getSessionUser();
  if (!user) {
    return <Link href="/connexion" className="rounded-xl bg-brand-600 px-3 py-1.5 font-semibold text-white hover:bg-brand-700">Connexion</Link>;
  }
  return (
    <div className="flex items-center gap-3">
      <Link href="/mon-espace" className="rounded-xl bg-brand-50 px-3 py-1.5 font-semibold text-brand-700 hover:bg-brand-100">Mon espace</Link>
      <Link href="/compte" className="hidden font-medium text-ink-700 hover:text-brand-600 md:inline">{user.email ?? "Mon compte"}</Link>
      <form action={signOut}>
        <button type="submit" className="rounded-xl border border-brand-100 px-2.5 py-1 font-semibold text-ink-700 hover:bg-brand-50">
          Se déconnecter
        </button>
      </form>
    </div>
  );
}

/** Barre du haut : nom de l’application, compte connecté et déconnexion. */
export function AccountBar() {
  return (
    <header className="flex items-center justify-between border-b border-brand-100 bg-white px-4 py-3 text-sm print:hidden">
      <div className="flex items-center gap-6">
        <Link href="/" aria-label="Accueil"><Logo size="sm" /></Link>
        <Link href="/associations" className="hidden font-semibold text-ink-700 hover:text-brand-600 sm:inline">Associations</Link>
        <Link href="/pro" className="hidden font-semibold text-ink-700 hover:text-brand-600 sm:inline">Espace pro</Link>
      </div>
      <Suspense fallback={<span className="text-ink-300">…</span>}>
        <AccountStatus />
      </Suspense>
    </header>
  );
}
