"use client";

/** Ouvre la fenêtre d'impression : « Enregistrer en PDF » donne le justificatif. */
export function PrintButton({ label = "Imprimer / PDF" }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()}
      className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 print:hidden">
      {label}
    </button>
  );
}
