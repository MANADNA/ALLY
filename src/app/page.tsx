import Link from "next/link";
import { APP_NAME } from "@/config/app";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-6 p-8">
      <h1 className="text-4xl font-semibold tracking-tight">{APP_NAME}</h1>
      <p className="text-lg text-zinc-600">
        Encaissez vos ventes et reversez automatiquement une part à l’association de votre choix.
      </p>
      <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
        Version de développement : aucun vrai paiement, données d’exemple uniquement.
      </p>
      <nav className="flex flex-wrap gap-3 text-sm">
        <Link className="rounded-lg border px-3 py-2" href="/pro">Espace professionnel</Link>
        <Link className="rounded-lg border px-3 py-2" href="/ong">Espace ONG</Link>
        <Link className="rounded-lg border px-3 py-2" href="/admin">Administration</Link>
        <Link className="rounded-lg border px-3 py-2" href="/connexion">Connexion</Link>
      </nav>
    </main>
  );
}
