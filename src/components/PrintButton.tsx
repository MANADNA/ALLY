"use client";
import { Button } from "@/components/ui/Button";

/** Imprimer ou enregistrer en PDF (fonction du navigateur). */
export function PrintButton({ label = "Télécharger en PDF / imprimer" }: { label?: string }) {
  return <Button type="button" onClick={() => window.print()} className="print:hidden">{label}</Button>;
}
