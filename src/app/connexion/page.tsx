import { APP_NAME } from "@/config/app";
import { LoginForm } from "./LoginForm";

export default function ConnexionPage() {
  return (
    <main className="mx-auto max-w-sm p-8">
      <h1 className="mb-6 text-2xl font-semibold">Connexion à {APP_NAME}</h1>
      <LoginForm />
    </main>
  );
}
