import Link from "next/link";
import { Suspense } from "react";
import { buttonClass } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { getSessionUser } from "@/lib/auth/session";
import { signOut } from "@/app/deconnexion/actions";

async function AccountStatus() {
  const user = await getSessionUser();
  if (!user) {
    return <Link href="/connexion" className={buttonClass("primary")}>Connexion</Link>;
  }
  return (
    <div className="flex items-center gap-3">
      <Link href="/mon-espace" className={buttonClass("primary")}>Mon espace</Link>
      <Link href="/compte" className="hidden font-medium text-ink-700 hover:text-brand-600 lg:inline">{user.email ?? "Mon compte"}</Link>
      <form action={signOut}>
        <button type="submit" className={buttonClass("secondary")}>
          Se déconnecter
        </button>
      </form>
    </div>
  );
}

/** Barre du haut : nom de l’application, compte connecté et déconnexion. */
export function AccountBar() {
  return (
    <header className="flex items-center justify-between gap-4 border-b-[1.5px] border-ink-900 bg-cream px-4 py-3 text-sm sm:px-8 print:hidden">
      <div className="flex items-center gap-6">
        <Link href="/" aria-label="Accueil"><Logo size="sm" /></Link>
        <Link href="/associations" className="label-mono hidden text-ink-900 hover:text-brand-600 sm:inline">[ Associations ]</Link>
        <Link href="/pro" className="label-mono hidden text-ink-900 hover:text-brand-600 sm:inline">[ Espace pro ]</Link>
      </div>
      <Suspense fallback={<span className="text-ink-300">…</span>}>
        <AccountStatus />
      </Suspense>
    </header>
  );
}
