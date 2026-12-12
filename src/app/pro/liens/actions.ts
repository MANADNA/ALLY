"use server";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { fieldErrors } from "@/components/forms/Field";
import { amountSchema, parseEncashmentForm } from "@/lib/encashments/schema";
import { areSelectable, getMyEncashment, requireProfessional } from "@/lib/encashments/queries";
import { computeSplit } from "@/lib/split";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export type FormState =
  | { status: "idle" }
  | { status: "error"; message: string; fields?: Record<string, string> }
  | { status: "done"; message: string };

const db = () => createSupabaseAdminClient();

/** Vérifie qu'une vente au prix indiqué laisse une part positive au professionnel. */
function checkSplit(kind: "artist" | "merchant", priceCents: number | null, ngoShareBps: number, contributionCents: number) {
  if (priceCents === null) return null;
  try {
    computeSplit({ professionalType: kind, priceCents, ngoShareBps, professionalContributionCents: contributionCents });
    return null;
  } catch (e) {
    return (e as Error).message;
  }
}

export async function createEncashment(_prev: FormState, form: FormData): Promise<FormState> {
  const { pro } = await requireProfessional();
  const parsed = parseEncashmentForm(form);
  if (!parsed.success) return { status: "error", message: "Certains champs sont à corriger.", fields: fieldErrors(parsed.error.issues) };
  const d = parsed.data;
  if (!(await areSelectable([d.organizationId, ...d.suggestedOrganizationIds]))) {
    return { status: "error", message: "Seules les associations vérifiées peuvent être choisies." };
  }
  const splitError = checkSplit(pro.kind, d.priceCents, d.ngoShareBps, d.contributionCents);
  if (splitError) return { status: "error", message: splitError };

  const { data, error } = await db()
    .from("encashments")
    .insert({
      professional_id: pro.id, kind: d.kind, title: d.title, description: d.description || null,
      price_cents: d.priceCents, default_organization_id: d.organizationId, ngo_share_bps: d.ngoShareBps,
      contribution_cents: d.contributionCents, cause: d.cause || null, message: d.message || null,
      allow_customer_choice: d.allowCustomerChoice,
    })
    .select("id")
    .single();
  if (error || !data) {
    console.error("[encaissement]", error?.code, error?.message);
    return { status: "error", message: `L’encaissement n’a pas pu être créé (erreur technique ${error?.code ?? "inconnue"}). Réessayez ou signalez ce code.` };
  }
  if (d.suggestedOrganizationIds.length) {
    await db().from("encashment_suggested_organizations").insert(
      d.suggestedOrganizationIds.map((organization_id, position) => ({ encashment_id: data.id, organization_id, position })),
    );
  }
  redirect(`/pro/liens/${data.id}`);
}

export async function setEncashmentStatus(form: FormData) {
  const { pro } = await requireProfessional();
  const id = String(form.get("id") ?? "");
  const status = String(form.get("status") ?? "");
  if (!["active", "paused", "archived"].includes(status)) return;
  const enc = await getMyEncashment(pro.id, id);
  if (!enc) return;
  await db().from("encashments").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
  refresh();
}

/** Encaissement en magasin : le montant est saisi par le professionnel, jamais par le client. */
export async function createPaymentRequest(_prev: FormState, form: FormData): Promise<FormState> {
  const { pro } = await requireProfessional();
  const id = String(form.get("id") ?? "");
  const enc = await getMyEncashment(pro.id, id);
  if (!enc || enc.kind !== "free_amount") return { status: "error", message: "Encaissement introuvable." };
  if (enc.status !== "active") return { status: "error", message: "Réactivez cet encaissement pour encaisser." };
  const amount = amountSchema.safeParse(String(form.get("amount") ?? ""));
  if (!amount.success) return { status: "error", message: amount.error.issues[0]?.message ?? "Montant invalide" };
  const splitError = checkSplit(pro.kind, amount.data, enc.ngo_share_bps, enc.contribution_cents);
  if (splitError) return { status: "error", message: splitError };
  const { data, error } = await db()
    .from("payment_requests")
    .insert({ encashment_id: enc.id, amount_cents: amount.data })
    .select("id")
    .single();
  if (error || !data) return { status: "error", message: "Impossible de créer l’encaissement." };
  redirect(`/pro/encaisser/${data.id}`);
}
