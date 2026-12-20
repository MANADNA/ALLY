import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/dashboard/EmptyState";

export const Loading = () => <p className="text-ink-500">Chargement…</p>;

export function NoContributionYet() {
  return (
    <EmptyState title="Votre premier achat solidaire vous attend"
      action={<ButtonLink href="/associations">Découvrir les associations</ButtonLink>}>
      Lorsque vous payez un artiste ou un commerçant partenaire en étant connecté (ou avec l’adresse email de ce compte),
      votre achat et la part reversée à l’association apparaissent ici.
    </EmptyState>
  );
}

export function Header({ eyebrow, title }: { eyebrow?: string; title: string }) {
  return (
    <div className="flex flex-col gap-1">
      {eyebrow && <p className="text-sm font-semibold text-brand-600">{eyebrow}</p>}
      <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
    </div>
  );
}
