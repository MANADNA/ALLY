import { redirect } from "next/navigation";

/** Ancienne adresse : la création de l'espace pro suit désormais le parcours guidé. */
export default function DevenirProPage() {
  redirect("/bienvenue/pro");
}
