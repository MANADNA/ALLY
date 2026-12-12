import { Card } from "@/components/ui/Card";

export default function Page() {
  return (
    <main className="flex max-w-3xl flex-col gap-5">
      <h1 className="text-2xl font-extrabold">Espace professionnel</h1>
      <Card>
        <p className="font-semibold">Bientôt ici (étape 7) :</p>
        <ul className="mt-3 flex flex-col gap-1.5 text-sm text-ink-700">
          <li>✓ Créer un lien de paiement en 10 secondes</li>
          <li>✓ Suivre ses ventes et ses contributions</li>
          <li>✓ Voir ses reversements à l’association</li>
          <li>✓ Accéder à sa page publique de transparence</li>
          <li>✓ Télécharger ses justificatifs</li>
        </ul>
        <p className="mt-4 text-xs text-ink-500">Menu prévu : Accueil · Ventes · Liens de paiement · Mon engagement · Impact · Paramètres.</p>
      </Card>
    </main>
  );
}
