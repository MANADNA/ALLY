"use client";
import { useEffect, useState } from "react";

/**
 * Choix d'images avec aperçu. Les photos sont réduites dans le navigateur avant l'envoi
 * (une photo de téléphone de 5 Mo devient ~300 Ko) : l'envoi reste rapide et sous la limite du serveur.
 */
export function ImageInput({ name, label, hint, multiple = false, max = 1, maxSide = 1600, current = [], error }: {
  name: string; label: string; hint?: string; multiple?: boolean; max?: number; maxSide?: number;
  current?: string[]; error?: string;
}) {
  const [previews, setPreviews] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => () => previews.forEach((p) => URL.revokeObjectURL(p)), [previews]);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    let files = Array.from(input.files ?? []);
    setNote(files.length > max ? `${max} image${max > 1 ? "s" : ""} au maximum : les premières sont gardées.` : null);
    files = files.slice(0, max);
    setBusy(true);
    const reduced = await Promise.all(files.map((f) => shrink(f, maxSide).catch(() => f)));
    try {
      const dt = new DataTransfer();
      reduced.forEach((f) => dt.items.add(f));
      input.files = dt.files;
    } catch {
      // Navigateur ancien : les fichiers d'origine sont envoyés tels quels.
    }
    setPreviews(reduced.map((f) => URL.createObjectURL(f)));
    setBusy(false);
  }

  const shown = previews.length ? previews : current;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="text-sm font-semibold text-ink-900">{label}</label>
      <div className="flex flex-wrap items-center gap-3">
        {shown.map((src) => (
          // eslint-disable-next-line @next/next/no-img-element -- aperçu local avant envoi
          <img key={src} src={src} alt="" className="h-16 w-16 rounded-xl border border-brand-100 object-cover" />
        ))}
        <label htmlFor={name}
          className="cursor-pointer rounded-xl border border-dashed border-brand-300 bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700 hover:bg-brand-100">
          {busy ? "Préparation…" : shown.length ? "Changer" : multiple ? "Choisir des photos" : "Choisir une image"}
        </label>
        <input id={name} name={name} type="file" accept="image/jpeg,image/png,image/webp"
          multiple={multiple} onChange={onChange} className="sr-only" />
      </div>
      {hint && !error && !note && <p className="text-xs text-ink-500">{hint}</p>}
      {note && <p className="text-xs text-warning-700">{note}</p>}
      {error && <p className="text-xs font-medium text-danger-700">{error}</p>}
    </div>
  );
}

/** Réduit une image à maxSide pixels de côté (WebP si possible, sinon JPEG sur fond blanc). */
async function shrink(file: File, maxSide: number): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size < 400_000) return file;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  const toBlob = (type: string) => new Promise<Blob | null>((res) => canvas.toBlob(res, type, 0.85));
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  let blob = await toBlob("image/webp");
  if (!blob || blob.type !== "image/webp") {
    ctx.globalCompositeOperation = "destination-over";
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    blob = await toBlob("image/jpeg");
  }
  if (!blob) return file;
  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.${ext}`, { type: blob.type });
}
