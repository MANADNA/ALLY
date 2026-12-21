import "server-only";
import { connection } from "next/server";
import { geocodeAddress } from "@/lib/geo/geocode";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

/** Point de la carte publique. Les professionnels n'y figurent que s'ils ont saisi une adresse. */
export interface MapPoint {
  kind: "association" | "commerce";
  name: string;
  city: string | null;
  href: string | null;
  latitude: number;
  longitude: number;
}

/** Associations validées encore sans coordonnées géocodées à chaque affichage (petit lot, pour rester rapide). */
const BACKFILL_PER_REQUEST = 5;

export async function listMapPoints(): Promise<MapPoint[]> {
  await connection();
  if (!isSupabaseConfigured()) return [];
  const db = createSupabaseAdminClient();
  const [orgs, pros] = await Promise.all([
    db.from("organizations").select("id, name, slug, city, postal_code, address_line1, latitude, longitude")
      .eq("status", "validated").limit(1000),
    db.from("professional_profiles").select("public_name, shop_city, latitude, longitude")
      .not("latitude", "is", null).limit(1000),
  ]);
  if (orgs.error) console.error("[carte] associations :", orgs.error.message);
  if (pros.error) console.error("[carte] commerces :", pros.error.message);

  type OrgRow = {
    id: string; name: string; slug: string; city: string | null; postal_code: string | null;
    address_line1: string | null; latitude: number | null; longitude: number | null;
  };
  const orgRows = (orgs.data ?? []) as OrgRow[];

  // Rattrapage : associations inscrites avant la carte (adresse connue, pas encore de coordonnées).
  const missing = orgRows.filter((o) => o.latitude === null && (o.city || o.postal_code)).slice(0, BACKFILL_PER_REQUEST);
  await Promise.all(missing.map(async (o) => {
    const c = await geocodeAddress({ line1: o.address_line1, postalCode: o.postal_code, city: o.city });
    if (!c) return;
    o.latitude = c.latitude;
    o.longitude = c.longitude;
    const { error } = await db.from("organizations").update(c).eq("id", o.id);
    if (error) console.error("[carte] coordonnées non enregistrées :", error.message);
  }));

  const points: MapPoint[] = [];
  for (const o of orgRows) {
    if (o.latitude === null || o.longitude === null) continue;
    points.push({ kind: "association", name: o.name, city: o.city, href: `/associations/${o.slug}`, latitude: o.latitude, longitude: o.longitude });
  }
  for (const p of (pros.data ?? []) as { public_name: string; shop_city: string | null; latitude: number; longitude: number }[]) {
    points.push({ kind: "commerce", name: p.public_name, city: p.shop_city, href: null, latitude: p.latitude, longitude: p.longitude });
  }
  return points;
}
