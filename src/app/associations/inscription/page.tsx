import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { getSessionUser } from "@/lib/auth/session";
import { listCategories } from "@/lib/organizations/queries";
import { ApplicationForm } from "./ApplicationForm";

async function FormOrLogin() {
  const user = await getSessionUser();
  if (!user) {
    return (
      <Card className="flex flex-col items-start gap-3">
        <p className="text-ink-700">Connectez-vous pour inscrire votre association. Un simple email suffit.</p>
        <ButtonLink href="/connexion?suite=/associations/inscription">Se connecter</ButtonLink>
      </Card>
    );
  }
  const categories = await listCategories();
  return (
    <Card className="p-6">
      <ApplicationForm categories={categories} defaultEmail={user.email ?? ""} />
    </Card>
  );
}

export default function InscriptionPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-10">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Inscrire mon association</h1>
        <p className="mt-2 text-ink-500">
          Chaque demande est vérifiée à la main avant d’apparaître dans la bibliothèque.
        </p>
      </div>
      <Suspense fallback={<p className="text-ink-500">Chargement…</p>}>
        <FormOrLogin />
      </Suspense>
    </main>
  );
}
