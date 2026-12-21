"use client";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type { MapPoint } from "@/lib/home/map";
import { MAP_COLORS } from "@/lib/home/map-colors";


/** Guadeloupe, marché de test : vue par défaut quand il n'y a encore aucun point. */
const DEFAULT_CENTER: [number, number] = [16.2, -61.55];
const DEFAULT_ZOOM = 9;

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function PartnersMap({ points }: { points: MapPoint[] }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let map: import("leaflet").Map | undefined;
    let cancelled = false;
    import("leaflet").then((L) => {
      if (cancelled || !ref.current) return;
      map = L.map(ref.current, { scrollWheelZoom: false, worldCopyJump: true });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      const markers = points.map((p) => {
        const label = `<strong>${escapeHtml(p.name)}</strong>${p.city ? `<br>${escapeHtml(p.city)}` : ""}` +
          (p.href ? `<br><a href="${escapeHtml(p.href)}">Voir l’association</a>` : "");
        return L.circleMarker([p.latitude, p.longitude], {
          radius: 9, weight: 3, color: "#ffffff", fillColor: MAP_COLORS[p.kind], fillOpacity: 1,
        }).bindPopup(label).addTo(map!);
      });
      if (markers.length > 0) {
        map.fitBounds(L.featureGroup(markers).getBounds().pad(0.3), { maxZoom: 12 });
      } else {
        map.setView(DEFAULT_CENTER, DEFAULT_ZOOM);
      }
    });
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [points]);

  return <div ref={ref} className="z-0 h-[26rem] w-full overflow-hidden rounded-[var(--radius-card)] border border-brand-100 sm:h-[32rem]"
    role="region" aria-label="Carte des associations et des commerces partenaires" />;
}
