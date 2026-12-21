import { redirect } from "next/navigation";

/** Les dons reçus sont désormais sur la page principale de l’espace association. */
export default function DonationsPage() {
  redirect("/ong");
}
