import Link from "next/link";
import { Suspense } from "react";
import { buttonClass } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { getSessionUser } from "@/lib/auth/session";
import { signOut } from "@/app/deconnexion/actions";

async function AccountStatus() {
  const user = await getSessionUser();
  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link href="/connexion" className={buttonClass("secondary", "min-h-11 whitespace-nowrap")}>Se connecter</Link>
        <span className="hidden sm:block"><Link href="/bienvenue" className={buttonClass("primary", "min-h-11 whitespace-nowrap")}>Créer mon compte</Link></span>
      </div>
    );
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

const NAV = [
  { href: "/#etapes", label: "Comment ça marche" },
  { href: "/associations", label: "Associations" },
  { href: "/#exemples", label: "Exemples" },
  { href: "/#prix", label: "Tarifs" },
];

/** Barre du haut : logo, quelques liens, compte connecté et déconnexion. */
export function AccountBar() {
  return (
    <header className="flex items-center justify-between gap-4 bg-cream px-4 py-3 text-sm sm:px-8 print:hidden">
      <div className="flex items-center gap-8">
        <Link href="/" aria-label="Accueil"><Logo size="md" /></Link>
        <nav aria-label="Menu principal" className="hidden gap-6 font-medium text-ink-900 lg:flex">
          {NAV.map((n) => <Link key={n.href} href={n.href} className="hover:text-brand-600">{n.label}</Link>)}
        </nav>
      </div>
      <Suspense fallback={<span className="text-ink-300">…</span>}>
        <AccountStatus />
      </Suspense>
    </header>
  );
}
