import { Suspense } from "react";
import { Card } from "@/components/ui/Card";
import { Logo } from "@/components/ui/Logo";
import { safeNextPath } from "@/lib/auth/redirect";
import { LoginForm } from "./LoginForm";

async function Form({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { suite, erreur, email } = await searchParams;
  return (
    <>
      {erreur && (
        <p className="rounded-xl bg-danger-50 px-4 py-3 text-sm text-danger-700">
          Ce lien de connexion n’est plus valable (expiré ou déjà utilisé). Demandez-en un nouveau et cliquez dessus une seule fois.
        </p>
      )}
      <LoginForm next={safeNextPath(Array.isArray(suite) ? suite[0] : suite)} email={typeof email === "string" ? email.slice(0, 200) : ""} />
    </>
  );
}

export default function ConnexionPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <main className="flex flex-1 items-center justify-center bg-surface px-4 py-16">
      <Card className="flex w-full max-w-sm flex-col gap-5 p-7">
        <Logo />
        <div>
          <h1 className="text-xl font-bold">Connexion ou inscription</h1>
          <p className="text-sm text-ink-500">Votre adresse email suffit, aucun mot de passe à retenir.</p>
        </div>
        <Suspense fallback={null}>
          <Form searchParams={searchParams} />
        </Suspense>
      </Card>
    </main>
  );
}
