import Link from "next/link";
import { Suspense } from "react";
import { listSelectableOrganizations, requireProfessional } from "@/lib/encashments/queries";
import { bpsToInput, centsToInput } from "@/lib/money/parse";
import { EncashmentForm } from "./EncashmentForm";

async function Content() {
  const { pro } = await requireProfessional();
  const organizations = await listSelectableOrganizations();
  return (
    <EncashmentForm organizations={organizations} proKind={pro.kind} defaults={{
      organizationId: pro.default_organization_id ?? "",
      ngoShare: bpsToInput(pro.default_ngo_share_bps || 1000),
      contribution: pro.default_contribution_cents ? centsToInput(pro.default_contribution_cents) : "",
      cause: pro.cause_message ?? "",
    }} />
  );
}

export default function NewEncashmentPage() {
  return (
    <main className="flex max-w-5xl flex-col gap-5">
      <Link href="/pro/liens" className="text-sm font-semibold text-brand-600">← Liens de paiement</Link>
      <h1 className="text-2xl font-extrabold">Nouveau lien de paiement</h1>
      <Suspense fallback={<p className="text-ink-500">Chargement…</p>}><Content /></Suspense>
    </main>
  );
}
