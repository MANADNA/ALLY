import { requireProfessional } from "@/lib/encashments/queries";
import { listMySales } from "@/lib/pro-dashboard/queries";
import { filterByPeriod, parisDay, parsePeriod, salesToCsv } from "@/lib/pro-dashboard/sales";

/** Export CSV des ventes du professionnel connecté (ouvrable dans Excel, Numbers, Google Sheets). */
export async function GET(request: Request) {
  const { pro } = await requireProfessional();
  const period = parsePeriod(new URL(request.url).searchParams.get("periode") ?? undefined);
  const sales = filterByPeriod(await listMySales(pro.id), period);
  return new Response(salesToCsv(sales), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="ventes-${period}-${parisDay(new Date())}.csv"`,
      "cache-control": "private, no-store",
    },
  });
}
