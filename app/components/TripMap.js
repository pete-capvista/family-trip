"use client";
import { useEffect, useRef } from "react";

export default function TripMap({ trip, selectedEventId }) {
  const mapNode = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);

  useEffect(() => {
    let cancelled = false;
    async function setup() {
      const maplibregl = (await import("maplibre-gl")).default;
      if (cancelled || !mapNode.current) return;
      const map = new maplibregl.Map({
        container: mapNode.current,
        style: process.env.NEXT_PUBLIC_MAP_STYLE_URL || "https://tiles.openfreemap.org/styles/liberty",
        center: [15, 25],
        zoom: 1.2,
        attributionControl: true
      });
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
      mapRef.current = map;

      const points = [];
      for (const stop of trip.stops || []) {
        if (stop.longitude == null || stop.latitude == null) continue;
        const el = document.createElement("button");
        el.className = "map-marker stop-marker";
        el.title = stop.name;
        const marker = new maplibregl.Marker({ element: el })
          .setLngLat([Number(stop.longitude), Number(stop.latitude)])
          .setPopup(new maplibregl.Popup({ offset: 18 }).setHTML(`<strong>${escapeHtml(stop.name)}</strong><br>${escapeHtml(stop.note || "")}`))
          .addTo(map);
        markersRef.current.push(marker);
        points.push([Number(stop.longitude), Number(stop.latitude)]);
      }
      for (const event of trip.events || []) {
        if (event.longitude == null || event.latitude == null) continue;
        const el = document.createElement("button");
        el.className = "map-marker event-marker";
        el.dataset.eventId = event.id;
        el.title = event.title;
        const marker = new maplibregl.Marker({ element: el })
          .setLngLat([Number(event.longitude), Number(event.latitude)])
          .setPopup(new maplibregl.Popup({ offset: 18 }).setHTML(`<strong>${escapeHtml(event.title)}</strong><br>${escapeHtml(event.location || "")}`))
          .addTo(map);
        markersRef.current.push(marker);
        points.push([Number(event.longitude), Number(event.latitude)]);
      }
      if (points.length > 1) {
        const bounds = points.reduce((b, p) => b.extend(p), new maplibregl.LngLatBounds(points[0], points[0]));
        map.fitBounds(bounds, { padding: 55, maxZoom: 5, duration: 0 });
      }
    }
    setup();
    return () => {
      cancelled = true;
      markersRef.current.forEach(m => m.remove());
      markersRef.current = [];
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [trip]);

  useEffect(() => {
    if (!selectedEventId || !mapRef.current) return;
    const event = trip.events?.find(e => e.id === selectedEventId);
    if (!event || event.longitude == null || event.latitude == null) return;
    mapRef.current.flyTo({ center: [Number(event.longitude), Number(event.latitude)], zoom: 11, essential: true });
    document.querySelectorAll(".event-marker").forEach(el => el.classList.toggle("active", el.dataset.eventId === selectedEventId));
  }, [selectedEventId, trip.events]);

  return <div ref={mapNode} className="trip-map" aria-label="Trip map" />;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", "'":"&#39;", '"':"&quot;" }[c]));
}
