import { Card } from "@/components/ui/Card";

export default function Page() {
  return (
    <main className="flex max-w-3xl flex-col gap-5">
      <h1 className="text-2xl font-extrabold">Espace association</h1>
      <Card>
        <p className="font-semibold">Bientôt ici (étape 8) :</p>
        <ul className="mt-3 flex flex-col gap-1.5 text-sm text-ink-700">
          <li>✓ Suivre les dons en temps réel</li>
          <li>✓ Voir le détail par artiste, commerçant et campagne</li>
          <li>✓ Télécharger les preuves de reversement</li>
          <li>✓ Mettre en avant ses projets et leur impact</li>
          <li>✓ Communiquer avec la communauté</li>
        </ul>
        <p className="mt-4 text-xs text-ink-500">Menu prévu : Accueil · Dons reçus · Projets · Impact · Preuves · Paramètres.</p>
      </Card>
    </main>
  );
}
