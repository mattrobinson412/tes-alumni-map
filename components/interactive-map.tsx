'use client';

// Governing Thought: Core interactive Leaflet map component.
// Differentiates church types with colored icons + per-type radius circles; auto-zooms on radius/center change;
// shows distance from center in popups (tied to radius filter). PostGIS markers, toggleable layers, haversine filter. <100 LOC.

import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Circle } from 'react-leaflet';
import L from 'leaflet';
import { MapMarker } from '@/lib/types';
import 'leaflet/dist/leaflet.css'; // Already in globals but ensure

// Fix Leaflet default icons for Next.js bundling
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// Helper to compute appropriate zoom level for given radius (larger radius = zoom out)
const getZoomForRadius = (miles: number): number => {
  if (miles <= 5) return 13;
  if (miles <= 10) return 12;
  if (miles <= 20) return 11;
  if (miles <= 30) return 10;
  return 9;
};

interface InteractiveMapProps {
  markers: MapMarker[];
  visibleCategories: Set<'campus' | 'alumni' | 'needs'>;
  radiusMiles: number;
  center?: [number, number];
  onMarkerClick?: (marker: MapMarker) => void;
}

function MapController({ center, radiusMiles }: { center?: [number, number]; radiusMiles: number }) {
  const map = useMap();
  const prevRadiusRef = useRef(radiusMiles);

  useEffect(() => {
    if (center) {
      const zoom = getZoomForRadius(radiusMiles);
      map.flyTo(center, zoom, { duration: 1.5 });
    } else if (radiusMiles !== prevRadiusRef.current) {
      // Radius changed without center update: adjust zoom to show new radius area
      const zoom = getZoomForRadius(radiusMiles);
      map.setZoom(zoom);
    }
    prevRadiusRef.current = radiusMiles;
  }, [center, radiusMiles, map]);

  return null;
}

export function InteractiveMap({
  markers,
  visibleCategories,
  radiusMiles,
  center = [25.7617, -80.1918], // Miami
  onMarkerClick,
}: InteractiveMapProps) {
  // Show ALL churches from church_markers (category filter only; radius is visual only)
  const filteredMarkers = markers.filter(m => 
    visibleCategories.has(m.category)
  );

  const categoryColors = {
    campus: '#22c55e',
    alumni: '#3b82f6',
    needs: '#ef4444',
  } as const;

  const getMarkerIcon = (category: string) => {
    const color = categoryColors[category as keyof typeof categoryColors] || '#666';
    return L.divIcon({
      className: 'custom-marker',
      html: `<div style="background:${color};width:18px;height:18px;border-radius:50%;border:2px solid white;box-shadow:0 2px 4px rgba(0,0,0,0.3);"></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });
  };

  return (
    <div className="relative w-full h-[600px] rounded-xl overflow-hidden border border-border">
      <MapContainer
        center={center}
        zoom={11}
        style={{ height: '100%', width: '100%' }}
        className="z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapController center={center} radiusMiles={radiusMiles} />
        
        {/* Radius filter circles per visible church type (colored accordingly) */}
        {Array.from(visibleCategories).map((cat) => {
          const color = categoryColors[cat as keyof typeof categoryColors] || '#3b82f6';
          return (
            <Circle
              key={cat}
              center={center}
              radius={radiusMiles * 1609.34} // miles to meters
              pathOptions={{
                color,
                fillColor: color,
                fillOpacity: 0.06,
                weight: 2,
                opacity: 0.7,
              }}
            />
          );
        })}
        
        {filteredMarkers.map((marker) => {
          // Distance from center for popup
          const R = 3958.8;
          const dLat = ((marker.lat - center[0]) * Math.PI) / 180;
          const dLon = ((marker.lng - center[1]) * Math.PI) / 180;
          const a = Math.sin(dLat/2)**2 + Math.cos(center[0]*Math.PI/180) * Math.cos(marker.lat*Math.PI/180) * Math.sin(dLon/2)**2;
          const distance = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
          return (
            <Marker
              key={marker.id}
              position={[marker.lat, marker.lng]}
              icon={getMarkerIcon(marker.category)}
              eventHandlers={{
                click: () => onMarkerClick?.(marker),
              }}
            >
              <Popup>
                <div className="min-w-[200px]">
                  <div className="font-semibold text-lg">{marker.name}</div>
                  <div className="text-sm text-muted-foreground">{marker.address}</div>
                  {marker.city && marker.state && (
                    <div className="text-xs text-muted-foreground">{marker.city}, {marker.state} {marker.postal_code}</div>
                  )}
                  <div className="text-xs text-muted-foreground mt-1">{distance.toFixed(1)} mi from center</div>
                  {marker.contact && (
                    <div className="text-sm mt-1">📞 {marker.contact}</div>
                  )}
                  {marker.website && (
                    <div className="text-sm mt-1">
                      <a href={marker.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline text-xs">🌐 Visit site</a>
                    </div>
                  )}
                  {marker.description && (
                    <div className="mt-3 pt-2 border-t text-xs leading-relaxed text-muted-foreground">
                      {marker.description}
                    </div>
                  )}
                  <div className="mt-2 text-xs uppercase tracking-widest" 
                       style={{ color: categoryColors[marker.category as keyof typeof categoryColors] }}>
                    {marker.category.toUpperCase()}
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
