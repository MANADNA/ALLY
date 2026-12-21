import { redirect } from "next/navigation";

/** Ancienne adresse : l'inscription d'une association suit désormais le parcours guidé. */
export default function InscriptionPage() {
  redirect("/bienvenue/association");
}
