import Link from "next/link";
import { Suspense } from "react";
import { Card } from "@/components/ui/Card";
import { PasswordForm } from "@/app/compte/PasswordForm";
import { PROTECTED_AREAS, hasRole } from "@/lib/auth/roles";
import { requireRole } from "@/lib/auth/session";
import { Header, Loading } from "../_components/Ui";

async function Settings() {
  const user = await requireRole("customer");
  const others = PROTECTED_AREAS.filter((a) => a.prefix !== "/mon-espace" && hasRole(user.roles, a.role));
  return (
    <>
      <Header title="Paramètres" />
      <Card className="flex flex-col gap-2">
        <h2 className="text-lg font-bold">Mon compte</h2>
        <p className="text-sm text-ink-700">Adresse email : <b>{user.email ?? "—"}</b></p>
        <p className="text-sm text-ink-500">
          Vos achats apparaissent ici quand vous payez en étant connecté, ou en donnant cette adresse email pour le reçu.
          Votre nom n’est jamais communiqué aux associations sans votre accord.
        </p>
      </Card>
      <Card>
        <h2 className="mb-1 text-lg font-bold">Mot de passe</h2>
        <p className="mb-3 text-sm text-ink-500">Pour vous connecter sans attendre d’email.</p>
        <PasswordForm />
      </Card>
      {(others.length > 0 || !hasRole(user.roles, "professional")) && (
        <Card className="flex flex-col gap-2">
          <h2 className="text-lg font-bold">Mes autres espaces</h2>
          {others.map((a) => <Link key={a.prefix} href={a.prefix} className="text-sm font-semibold text-brand-600 underline">{a.label}</Link>)}
          {!hasRole(user.roles, "professional") && <Link href="/bienvenue/pro" className="text-sm font-semibold text-brand-600 underline">Vous êtes artiste ou commerçant ? Créer mon espace professionnel</Link>}
        </Card>
      )}
    </>
  );
}

export default function SettingsPage() {
  return <main className="flex max-w-3xl flex-col gap-6"><Suspense fallback={<Loading />}><Settings /></Suspense></main>;
}
