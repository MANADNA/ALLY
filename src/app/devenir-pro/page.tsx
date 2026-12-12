import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { getSessionUser } from "@/lib/auth/session";
import { getProfessionalByUser } from "@/lib/encashments/queries";
import { ProForm } from "./ProForm";

async function Content() {
  const user = await getSessionUser();
  if (!user) {
    return (
      <Card className="flex flex-col items-start gap-3">
        <p className="text-ink-700">Connectez-vous pour créer votre espace professionnel. Un simple email suffit.</p>
        <ButtonLink href="/connexion?suite=/devenir-pro">Se connecter</ButtonLink>
      </Card>
    );
  }
  if (await getProfessionalByUser(user.id)) redirect("/pro");
  return <Card className="p-6"><ProForm /></Card>;
}

export default function DevenirProPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-10">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Encaissez en soutenant une cause</h1>
        <p className="mt-2 text-ink-500">Créez votre espace en une minute, puis votre premier lien de paiement en 10 secondes.</p>
      </div>
      <Suspense fallback={<p className="text-ink-500">Chargement…</p>}><Content /></Suspense>
    </main>
  );
}
