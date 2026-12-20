import { AuthLinkError } from "@/components/AuthLinkError";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Logo } from "@/components/ui/Logo";
import { APP_NAME } from "@/config/app";

const STEPS = [
  { n: 1, title: "Créez un lien en 10 secondes", text: "Une œuvre, une prestation ou un montant libre, et l’association que vous soutenez." },
  { n: 2, title: "Partagez-le partout", text: "Instagram, site, QR code en boutique : vos clients paient en un geste." },
  { n: 3, title: "La répartition est automatique", text: "Chaque part est versée au bon bénéficiaire, avec la preuve et le suivi en temps réel." },
];

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <AuthLinkError />
      <section className="bg-gradient-to-b from-brand-50 to-white px-4 py-16">
        <div className="mx-auto flex max-w-5xl flex-col items-start gap-6">
          <Logo size="lg" />
          <h1 className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            La solution solidaire simple, automatique et 100 % transparente
          </h1>
          <p className="max-w-2xl text-lg text-ink-500">
            Vendez, encaissez, reversez à l’association de votre choix et suivez l’impact, sans complexité.
          </p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/associations">Découvrir les associations</ButtonLink>
            <ButtonLink href="/associations/inscription" variant="secondary">Inscrire mon association</ButtonLink>
            <ButtonLink href="/devenir-pro" variant="secondary">Encaisser en soutenant une cause</ButtonLink>
          </div>
          <p className="rounded-xl bg-warning-50 px-3 py-2 text-sm text-warning-700">
            Version de développement de {APP_NAME} : aucun vrai paiement, données d’exemple uniquement.
          </p>
        </div>
      </section>
      <section className="mx-auto grid w-full max-w-5xl gap-4 px-4 py-12 sm:grid-cols-3">
        {STEPS.map((s) => (
          <Card key={s.n} className="flex flex-col gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 font-bold text-white">{s.n}</span>
            <h2 className="font-bold">{s.title}</h2>
            <p className="text-sm text-ink-500">{s.text}</p>
          </Card>
        ))}
      </section>
    </main>
  );
}
