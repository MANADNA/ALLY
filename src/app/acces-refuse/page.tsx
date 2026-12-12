import Link from "next/link";

export default function AccesRefuse() {
  return (
    <main className="mx-auto max-w-md p-8">
      <h1 className="text-2xl font-semibold">Accès refusé</h1>
      <p className="mt-2 text-zinc-600">Votre compte n’a pas accès à cet espace.</p>
      <Link href="/" className="mt-4 inline-block underline">Retour à l’accueil</Link>
    </main>
  );
}
