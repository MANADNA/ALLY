import "server-only";
import { checkImage } from "@/lib/organizations/media";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

/** Espace de stockage public des images (migration 20261221000000). */
const BUCKET = "medias";
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export type UploadResult = { ok: true; url: string } | { ok: false; message: string };

/** Un fichier réellement choisi dans le formulaire (un champ vide arrive comme un fichier de 0 octet). */
export function chosenFiles(form: FormData, name: string): File[] {
  return form.getAll(name).filter((v): v is File => typeof v === "object" && v !== null && "size" in v && v.size > 0);
}

/** Envoie une image (déjà réduite dans le navigateur) et renvoie son adresse publique. */
export async function uploadImage(file: File, folder: string): Promise<UploadResult> {
  const check = checkImage(file);
  if (!check.ok) return check;
  const path = `${folder}/${crypto.randomUUID()}.${EXT[file.type] ?? "jpg"}`;
  const storage = createSupabaseAdminClient().storage.from(BUCKET);
  const { error } = await storage.upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
  if (error) {
    console.error("[images] envoi impossible :", error.message);
    return { ok: false, message: "L’image n’a pas pu être enregistrée. Réessayez dans un instant." };
  }
  return { ok: true, url: storage.getPublicUrl(path).data.publicUrl };
}

/** Envoie plusieurs images ; s'arrête à la première erreur. */
export async function uploadImages(files: File[], folder: string): Promise<{ ok: true; urls: string[] } | { ok: false; message: string }> {
  const urls: string[] = [];
  for (const f of files) {
    const r = await uploadImage(f, folder);
    if (!r.ok) return r;
    urls.push(r.url);
  }
  return { ok: true, urls };
}
