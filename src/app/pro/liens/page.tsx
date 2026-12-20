import Link from "next/link";
import { Suspense } from "react";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ENCASHMENT_STATUS_LABELS } from "@/lib/encashments/schema";
import { listMyEncashments, requireProfessional } from "@/lib/encashments/queries";
import { formatBps, formatCents } from "@/lib/money/parse";

async function List() {
  const { pro } = await requireProfessional();
  const items = await listMyEncashments(pro.id);
  if (items.length === 0) {
    return (
      <Card className="flex flex-col items-start gap-3">
        <p className="font-bold">Aucun lien pour l’instant</p>
        <ButtonLink href="/pro/liens/nouveau">Créer mon premier lien</ButtonLink>
      </Card>
    );
  }
  return (
    <ul className="flex flex-col gap-2">
      {items.map((e) => (
        <li key={e.id}>
          <Link href={`/pro/liens/${e.id}`}>
            <Card className="flex flex-col gap-2 p-4 hover:border-brand-300 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-bold">{e.title}</p>
                <p className="text-xs text-ink-500">
                  {e.kind === "product" ? formatCents(e.price_cents ?? 0) : "Montant libre"} · {formatBps(e.ngo_share_bps)} reversés
                  {e.contribution_cents > 0 && ` + ${formatCents(e.contribution_cents)}`}
                </p>
              </div>
              <Badge tone={e.status === "active" ? "success" : e.status === "paused" ? "warning" : "neutral"}>
                {ENCASHMENT_STATUS_LABELS[e.status]}
              </Badge>
            </Card>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function LinksPage() {
  return (
    <main className="flex max-w-4xl flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Liens de paiement</h1>
          <p className="text-sm text-ink-500">Ouvrez un lien pour obtenir son QR code et le bouton à intégrer sur votre site.</p>
        </div>
        <ButtonLink href="/pro/liens/nouveau">Créer un lien</ButtonLink>
      </div>
      <Suspense fallback={<p className="text-ink-500">Chargement…</p>}><List /></Suspense>
    </main>
  );
}
