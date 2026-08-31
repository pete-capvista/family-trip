"use client";


import { useEffect, useRef } from "react";

export default function TripMap({ trip, selectedEventId }) {
  const mapNode = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);

  useEffect(() => {
    let cancelled = false;

    async function setup() {
      const maplibregl = await import("maplibre-gl");

      if (cancelled || !mapNode.current) return;

      const map = new maplibregl.Map({
        container: mapNode.current,
        style:
          process.env.NEXT_PUBLIC_MAP_STYLE_URL ||
          "https://tiles.openfreemap.org/styles/liberty",
        center: [15, 25],
        zoom: 1.2,
        attributionControl: true,
      });

      map.addControl(
        new maplibregl.NavigationControl({
          showCompass: false,
        }),
        "top-right"
      );

      mapRef.current = map;

      const points = [];

      for (const stop of trip.stops || []) {
        if (stop.longitude == null || stop.latitude == null) continue;

        const longitude = Number(stop.longitude);
        const latitude = Number(stop.latitude);

        const el = document.createElement("button");
        el.className = "map-marker stop-marker";
        el.title = stop.name;

        const marker = new maplibregl.Marker({ element: el })
          .setLngLat([longitude, latitude])
          .setPopup(
            new maplibregl.Popup({ offset: 18 }).setHTML(
              `<strong>${escapeHtml(stop.name)}</strong><br>${escapeHtml(
                stop.note || ""
              )}`
            )
          )
          .addTo(map);

        markersRef.current.push(marker);
        points.push([longitude, latitude]);
      }

      for (const event of trip.events || []) {
        if (event.longitude == null || event.latitude == null) continue;

        const longitude = Number(event.longitude);
        const latitude = Number(event.latitude);

        const el = document.createElement("button");
        el.className = "map-marker event-marker";
        el.dataset.eventId = event.id;
        el.title = event.title;

        const marker = new maplibregl.Marker({ element: el })
          .setLngLat([longitude, latitude])
          .setPopup(
            new maplibregl.Popup({ offset: 18 }).setHTML(
              `<strong>${escapeHtml(event.title)}</strong><br>${escapeHtml(
                event.location || ""
              )}`
            )
          )
          .addTo(map);

        markersRef.current.push(marker);
        points.push([longitude, latitude]);
      }

      if (points.length > 1) {
        const bounds = new maplibregl.LngLatBounds();

        points.forEach((point) => {
          bounds.extend(point);
        });

        map.fitBounds(bounds, {
          padding: 55,
          maxZoom: 5,
          duration: 0,
        });
      }
    }

    setup().catch((error) => {
      console.error("Failed to initialise trip map:", error);
    });

    return () => {
      cancelled = true;

      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];

      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [trip]);

  useEffect(() => {
    if (!selectedEventId || !mapRef.current) return;

    const event = trip.events?.find(
      (item) => item.id === selectedEventId
    );

    if (
      !event ||
      event.longitude == null ||
      event.latitude == null
    ) {
      return;
    }

    mapRef.current.flyTo({
      center: [
        Number(event.longitude),
        Number(event.latitude),
      ],
      zoom: 11,
      essential: true,
    });

    document
      .querySelectorAll(".event-marker")
      .forEach((el) =>
        el.classList.toggle(
          "active",
          el.dataset.eventId === selectedEventId
        )
      );
  }, [selectedEventId, trip.events]);

  return (
    <div
      ref={mapNode}
      className="trip-map"
      aria-label="Trip map"
    />
  );
}

function escapeHtml(value) {
  return String(value).replace(
    /[&<>'"]/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        "'": "&#39;",
        '"': "&quot;",
      })[char]
  );
}