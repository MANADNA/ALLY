import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CopyButton } from "@/components/CopyButton";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ENCASHMENT_STATUS_LABELS } from "@/lib/encashments/schema";
import { getMyEncashment, listSelectableOrganizations, requireProfessional } from "@/lib/encashments/queries";
import { getBaseUrl } from "@/lib/http/base-url";
import { formatBps, formatCents } from "@/lib/money/parse";
import { buildEmbedSnippet } from "@/lib/pro-dashboard/embed";
import { qrSvg } from "@/lib/qr";
import { setEncashmentStatus } from "../actions";
import { AmountForm } from "./AmountForm";

async function Details({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { pro } = await requireProfessional();
  const [enc, orgs, base] = await Promise.all([getMyEncashment(pro.id, id), listSelectableOrganizations(), getBaseUrl()]);
  if (!enc) notFound();
  const link = enc.payment_links[0];
  const url = link ? `${base}/payer/${link.public_id}` : null;
  const org = orgs.find((o) => o.id === enc.default_organization_id);

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold">{enc.title}</h1>
        <Badge tone={enc.status === "active" ? "success" : enc.status === "paused" ? "warning" : "neutral"}>{ENCASHMENT_STATUS_LABELS[enc.status]}</Badge>
      </div>
      <Card className="grid gap-2 text-sm sm:grid-cols-2">
        <p><span className="text-ink-500">Prix : </span><b>{enc.kind === "product" ? formatCents(enc.price_cents ?? 0) : "montant libre"}</b></p>
        <p><span className="text-ink-500">Association : </span><b>{org?.name ?? "—"}</b></p>
        <p><span className="text-ink-500">Part reversée : </span><b>{formatBps(enc.ngo_share_bps)}</b>
          {enc.contribution_cents > 0 && <> + <b>{formatCents(enc.contribution_cents)}</b> de contribution</>}</p>
        {enc.cause && <p><span className="text-ink-500">Cause : </span><b>{enc.cause}</b></p>}
      </Card>

      {enc.kind === "free_amount" ? (
        <Card className="flex flex-col gap-3">
          <h2 className="font-bold">Encaisser en magasin</h2>
          <p className="text-sm text-ink-500">Saisissez le montant : un QR code s’affiche, votre client le scanne et paie.</p>
          <AmountForm id={enc.id} />
        </Card>
      ) : url && (
        <Card className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="shrink-0 rounded-2xl border border-brand-100 p-2" dangerouslySetInnerHTML={{ __html: await qrSvg(url, 180) }} />
          <div className="flex min-w-0 flex-col gap-3">
            <h2 className="font-bold">Lien de paiement</h2>
            <code className="break-all rounded-xl bg-surface px-3 py-2 text-xs">{url}</code>
            <div className="flex flex-wrap gap-2">
              <CopyButton text={url} />
              <a href={`/payer/${link.public_id}`} target="_blank" className={buttonClass("secondary")}>Voir la page de paiement</a>
            </div>
            <p className="text-xs font-semibold text-ink-500">Télécharger le QR code :</p>
            <div className="flex flex-wrap gap-2">
              <a href={`/api/qr/${link.public_id}?format=affiche`} className={buttonClass("ghost")}>Affiche (A5)</a>
              <a href={`/api/qr/${link.public_id}?format=carte`} className={buttonClass("ghost")}>Carte</a>
            </div>
          </div>
        </Card>
      )}

      {url && enc.kind === "product" && <EmbedCard url={url} />}

      <Card className="flex flex-wrap items-center gap-2">
        <span className="mr-2 text-sm font-semibold">Statut :</span>
        {(["active", "paused", "archived"] as const).filter((s) => s !== enc.status).map((s) => (
          <form key={s} action={setEncashmentStatus}>
            <input type="hidden" name="id" value={enc.id} />
            <input type="hidden" name="status" value={s} />
            <button type="submit" className={buttonClass(s === "active" ? "primary" : "secondary")}>
              {s === "active" ? "Réactiver" : s === "paused" ? "Mettre en pause" : "Archiver"}
            </button>
          </form>
        ))}
      </Card>
    </>
  );
}

/** Bouton à coller sur le site du professionnel : aperçu, deux styles, code prêt à copier. */
function EmbedCard({ url }: { url: string }) {
  const variants = (["plein", "contour"] as const).map((style) => ({ style, html: buildEmbedSnippet({ url, label: "Acheter et soutenir", style }) }));
  return (
    <Card className="flex flex-col gap-4">
      <div>
        <h2 className="font-bold">Bouton pour votre site</h2>
        <p className="text-sm text-ink-500">Copiez ce code dans votre site (Wix, WordPress, Shopify, Squarespace…) : vos visiteurs paient en un clic et soutiennent votre association.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {variants.map((v) => (
          <div key={v.style} className="flex flex-col gap-3 rounded-2xl border border-brand-100 p-4">
            <div className="flex min-h-20 items-center justify-center rounded-xl bg-surface p-4" dangerouslySetInnerHTML={{ __html: v.html }} />
            <code className="line-clamp-3 break-all rounded-xl bg-surface px-3 py-2 text-[11px] text-ink-500">{v.html}</code>
            <CopyButton text={v.html} label={v.style === "plein" ? "Copier le bouton bleu" : "Copier le bouton blanc"} />
          </div>
        ))}
      </div>
    </Card>
  );
}

export default function EncashmentPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="flex max-w-3xl flex-col gap-5">
      <Link href="/pro/liens" className="text-sm font-semibold text-brand-600">← Liens de paiement</Link>
      <Suspense fallback={<p className="text-ink-500">Chargement…</p>}><Details params={params} /></Suspense>
    </main>
  );
}
