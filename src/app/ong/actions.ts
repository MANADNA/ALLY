"use server";
import { revalidatePath } from "next/cache";
import { writeAudit } from "@/lib/audit";
import { fieldErrors } from "@/components/forms/Field";
import { formFields, organizationProfileSchema, postSchema, projectSchema } from "@/lib/organizations/content";
import { MAX_PHOTOS } from "@/lib/organizations/media";
import { requireOrganizationMember } from "@/lib/organizations/membership";
import { chosenFiles, uploadImages } from "@/lib/storage/images";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export type FormState =
  | { status: "idle" }
  | { status: "done"; message: string }
  | { status: "error"; message: string; fieldErrors?: Record<string, string> };

const NO_ORG: FormState = { status: "error", message: "Aucune association n’est rattachée à votre compte." };
const INVALID = "Vérifiez les champs signalés.";

/** Fiche publique : présentation, site, logo, couverture, vidéo, photos, email de contact. */
export async function updateProfile(_prev: FormState, form: FormData): Promise<FormState> {
  const { user, org } = await requireOrganizationMember();
  if (!org) return NO_ORG;
  const parsed = organizationProfileSchema.safeParse(formFields(form, ["description", "website", "logoUrl", "coverImageUrl", "contactEmail", "videoUrl"]));
  if (!parsed.success) return { status: "error", message: INVALID, fieldErrors: fieldErrors(parsed.error.issues) };
  const d = parsed.data;

  // Images choisies : envoyées au stockage, elles remplacent l'adresse existante.
  const folder = `organizations/${org.id}`;
  const [logo] = chosenFiles(form, "logo");
  const [cover] = chosenFiles(form, "cover");
  const removed = new Set(form.getAll("removePhoto").map(String));
  const keptPhotos = org.photo_urls.filter((u) => !removed.has(u));
  const newPhotos = chosenFiles(form, "photos").slice(0, Math.max(0, MAX_PHOTOS - keptPhotos.length));
  const uploads = await uploadImages([...(logo ? [logo] : []), ...(cover ? [cover] : []), ...newPhotos], folder);
  if (!uploads.ok) return { status: "error", message: uploads.message };
  const urls = [...uploads.urls];
  const logoUrl = logo ? urls.shift()! : d.logoUrl;
  const coverUrl = cover ? urls.shift()! : d.coverImageUrl;

  const after = {
    description: d.description, website: d.website, logo_url: logoUrl, cover_image_url: coverUrl,
    contact_email: d.contactEmail, video_url: d.videoUrl, photo_urls: [...keptPhotos, ...urls],
  };
  const { error } = await createSupabaseAdminClient().from("organizations")
    .update({ ...after, updated_at: new Date().toISOString() }).eq("id", org.id);
  if (error) return { status: "error", message: `Enregistrement impossible (${error.code}).` };
  await writeAudit({ actorId: user.id, action: "organization.profile_updated", entityType: "organization", entityId: org.id,
    before: { description: org.description, website: org.website, logo_url: org.logo_url, cover_image_url: org.cover_image_url,
      contact_email: org.contact_email, video_url: org.video_url, photo_urls: org.photo_urls }, after });
  revalidatePath("/ong", "layout");
  revalidatePath(`/associations/${org.slug}`);
  return { status: "done", message: "Fiche publique enregistrée." };
}

export async function createProject(_prev: FormState, form: FormData): Promise<FormState> {
  const { user, org } = await requireOrganizationMember();
  if (!org) return NO_ORG;
  const parsed = projectSchema.safeParse(formFields(form, ["title", "summary", "imageUrl", "goalCents"]));
  if (!parsed.success) return { status: "error", message: INVALID, fieldErrors: fieldErrors(parsed.error.issues) };
  const d = parsed.data;
  const { data, error } = await createSupabaseAdminClient().from("organization_projects").insert({
    organization_id: org.id, title: d.title, summary: d.summary, image_url: d.imageUrl, goal_cents: d.goalCents, created_by: user.id,
  }).select("id").single();
  if (error || !data) return { status: "error", message: `Enregistrement impossible (${error?.code ?? "inconnu"}).` };
  await writeAudit({ actorId: user.id, action: "organization.project_created", entityType: "organization_project", entityId: data.id, after: d });
  revalidatePath("/ong", "layout");
  return { status: "done", message: `Projet « ${d.title} » publié.` };
}

/** Terminer, rouvrir ou archiver un projet (jamais supprimé). */
export async function setProjectStatus(form: FormData): Promise<void> {
  const { user, org } = await requireOrganizationMember();
  if (!org) return;
  const id = String(form.get("projectId") ?? "");
  const status = String(form.get("status") ?? "");
  if (!["active", "completed", "archived"].includes(status) || !/^[0-9a-f-]{36}$/i.test(id)) return;
  const { error } = await createSupabaseAdminClient().from("organization_projects")
    .update({ status, completed_at: status === "completed" ? new Date().toISOString() : null, updated_at: new Date().toISOString() })
    .eq("id", id).eq("organization_id", org.id);
  if (error) throw new Error(`Projet non modifié : ${error.message}`);
  await writeAudit({ actorId: user.id, action: "organization.project_status", entityType: "organization_project", entityId: id, after: { status } });
  revalidatePath("/ong", "layout");
}

export async function createPost(_prev: FormState, form: FormData): Promise<FormState> {
  const { user, org } = await requireOrganizationMember();
  if (!org) return NO_ORG;
  const parsed = postSchema.safeParse(formFields(form, ["kind", "title", "body", "projectId", "imageUrl", "impactValue", "impactUnit"]));
  if (!parsed.success) return { status: "error", message: INVALID, fieldErrors: fieldErrors(parsed.error.issues) };
  const d = parsed.data;
  const db = createSupabaseAdminClient();
  if (d.projectId) {
    const { data: project } = await db.from("organization_projects").select("id").eq("id", d.projectId).eq("organization_id", org.id).maybeSingle();
    if (!project) return { status: "error", message: "Projet introuvable.", fieldErrors: { projectId: "Projet introuvable" } };
  }
  const { data, error } = await db.from("organization_posts").insert({
    organization_id: org.id, project_id: d.projectId, kind: d.kind, title: d.title, body: d.body, image_url: d.imageUrl,
    impact_value: d.impactValue, impact_unit: d.impactUnit, created_by: user.id,
  }).select("id").single();
  if (error || !data) return { status: "error", message: `Publication impossible (${error?.code ?? "inconnu"}).` };
  await writeAudit({ actorId: user.id, action: "organization.post_published", entityType: "organization_post", entityId: data.id, after: d });
  revalidatePath("/ong", "layout");
  revalidatePath(`/associations/${org.slug}`);
  return { status: "done", message: "Publié : vos soutiens le verront dans leur espace." };
}

/** Retirer une publication : elle est masquée, jamais supprimée (traçabilité). */
export async function withdrawPost(form: FormData): Promise<void> {
  const { user, org } = await requireOrganizationMember();
  if (!org) return;
  const id = String(form.get("postId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  const { error } = await createSupabaseAdminClient().from("organization_posts").update({ hidden: true }).eq("id", id).eq("organization_id", org.id);
  if (error) throw new Error(`Publication non retirée : ${error.message}`);
  await writeAudit({ actorId: user.id, action: "organization.post_withdrawn", entityType: "organization_post", entityId: id });
  revalidatePath("/ong", "layout");
  revalidatePath(`/associations/${org.slug}`);
}
