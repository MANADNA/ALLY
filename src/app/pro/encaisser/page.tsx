import { redirect } from "next/navigation";

/** « Encaisser » sans lien choisi : on commence par créer (ou choisir) un lien de paiement. */
export default function EncaisserPage() {
  redirect("/pro/liens/nouveau");
}
