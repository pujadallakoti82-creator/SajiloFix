import { useEffect, useRef } from 'react';
import L from 'leaflet';

interface LocationMapProps {
  latitude: number | null;
  longitude: number | null;
  interactive?: boolean;
  onSelect?: (lat: number, lng: number) => void;
  heightClass?: string;
}

// Default center: Lalitpur / Kathmandu Valley
const DEFAULT_LAT = 27.6778;
const DEFAULT_LNG = 85.3186;

const pinIcon = L.divIcon({
  className: 'sajilofix-map-pin',
  html: `<div style="width:20px;height:20px;border-radius:9999px;background:#159A91;border:3px solid #173B57;box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

export function LocationMap({
  latitude,
  longitude,
  interactive = false,
  onSelect,
  heightClass = 'h-72',
}: LocationMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialLat = latitude ?? DEFAULT_LAT;
    const initialLng = longitude ?? DEFAULT_LNG;

    const map = L.map(containerRef.current, {
      center: [initialLat, initialLng],
      zoom: latitude !== null && longitude !== null ? 15 : 13,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    if (latitude !== null && longitude !== null) {
      markerRef.current = L.marker([latitude, longitude], { icon: pinIcon }).addTo(map);
    }

    if (interactive) {
      map.on('click', (e: L.LeafletMouseEvent) => {
        const lat = Number(e.latlng.lat.toFixed(6));
        const lng = Number(e.latlng.lng.toFixed(6));
        if (markerRef.current) {
          markerRef.current.setLatLng([lat, lng]);
        } else {
          markerRef.current = L.marker([lat, lng], { icon: pinIcon }).addTo(map);
        }
        onSelect?.(lat, lng);
      });
    }

    mapRef.current = map;

    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [interactive]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (latitude !== null && longitude !== null) {
      if (markerRef.current) {
        markerRef.current.setLatLng([latitude, longitude]);
      } else {
        markerRef.current = L.marker([latitude, longitude], { icon: pinIcon }).addTo(map);
      }
      map.setView([latitude, longitude], Math.max(map.getZoom(), 14));
    } else if (markerRef.current) {
      markerRef.current.remove();
      markerRef.current = null;
    }
  }, [latitude, longitude]);

  return (
    <div
      ref={containerRef}
      className={`w-full rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#E2E8F0] ${heightClass}`}
      aria-label={interactive ? 'Click on the map to pin problem location' : 'Complaint location map'}
    />
  );
}
