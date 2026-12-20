import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { hasRole } from "@/lib/auth/roles";
import { STATUS_LABELS, centsToCsvAmount, toCsv } from "@/lib/contributions/aggregate";
import { listOrganizationContributions } from "@/lib/contributions/queries";
import { getMyOrganization } from "@/lib/organizations/queries";
import { slugify } from "@/lib/organizations/application";

/** Export CSV des dons reçus par l’association du membre connecté (sans données personnelles des donateurs). */
export async function GET() {
  const user = await getSessionUser();
  if (!user || !hasRole(user.roles, "ngo_member")) return new NextResponse("Accès refusé", { status: 403 });
  const org = await getMyOrganization(user.id);
  if (!org) return new NextResponse("Aucune association rattachée", { status: 404 });
  const items = await listOrganizationContributions(org.id);
  const csv = toCsv(
    ["Date", "Artiste ou commerçant", "Campagne", "Statut", "Montant reçu (EUR)", "dont part de la vente", "dont don libre du client", "dont contribution du vendeur", "Référence"],
    items.map((c) => [
      new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", dateStyle: "short", timeStyle: "short" }).format(new Date(c.createdAt)),
      c.professionalName, c.encashmentTitle, STATUS_LABELS[c.status],
      centsToCsvAmount(c.ngoTotalCents),
      centsToCsvAmount(c.ngoTotalCents - c.freeDonationCents - c.professionalContributionCents),
      centsToCsvAmount(c.freeDonationCents), centsToCsvAmount(c.professionalContributionCents), c.id,
    ]),
  );
  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="dons-${slugify(org.name) || "association"}-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
