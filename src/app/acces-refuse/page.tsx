import Link from "next/link";

export default function AccesRefuse() {
  return (
    <main className="mx-auto max-w-md p-8">
      <h1 className="text-2xl font-semibold">Accès refusé</h1>
      <p className="mt-2 text-zinc-600">Votre compte n’a pas accès à cet espace.</p>
      <p className="mt-2 text-zinc-600">
        Vous pouvez vérifier vos rôles sur la page <Link href="/compte" className="underline">Mon compte</Link>.
      </p>
      <Link href="/" className="mt-4 inline-block underline">Retour à l’accueil</Link>
    </main>
  );
}
