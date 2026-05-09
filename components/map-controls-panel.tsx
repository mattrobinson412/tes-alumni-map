'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { MapMarker } from '@/lib/types';
import { calculateDistance } from '@/lib/utils';
import { Filter, X } from 'lucide-react';

interface MapControlsPanelProps {
  radiusMiles: number;
  searchQuery: string;
  onRadiusChange: (value: number) => void;
  onSearchQueryChange: (value: string) => void;
  onSearch: () => void;
  selectedMarker: MapMarker | null;
  markers: MapMarker[];
  isAdmin: boolean;
  center?: [number, number];
  onClose: () => void;
  onManage: () => void;
}

export function MapControlsPanel({
  radiusMiles,
  searchQuery,
  onRadiusChange,
  onSearchQueryChange,
  onSearch,
  selectedMarker,
  markers,
  isAdmin,
  center,
  onClose,
  onManage,
}: MapControlsPanelProps) {
  const getNearestChurches = (selected: MapMarker) => {
    if (selected.category !== 'needs') return { campus: null, alumni: null };
    const campusMarkers = markers.filter(m => m.category === 'campus' && m.id !== selected.id);
    const alumniMarkers = markers.filter(m => m.category === 'alumni' && m.id !== selected.id);

    let nearestCampus = campusMarkers[0] || null;
    let nearestAlumni = alumniMarkers[0] || null;

    if (nearestCampus) {
      let minDist = calculateDistance(selected.lat, selected.lng, nearestCampus.lat, nearestCampus.lng);
      for (const m of campusMarkers) {
        const dist = calculateDistance(selected.lat, selected.lng, m.lat, m.lng);
        if (dist < minDist) {
          minDist = dist;
          nearestCampus = m;
        }
      }
    }
    if (nearestAlumni) {
      let minDist = calculateDistance(selected.lat, selected.lng, nearestAlumni.lat, nearestAlumni.lng);
      for (const m of alumniMarkers) {
        const dist = calculateDistance(selected.lat, selected.lng, m.lat, m.lng);
        if (dist < minDist) {
          minDist = dist;
          nearestAlumni = m;
        }
      }
    }

    return {
      campus: nearestCampus
        ? {
            name: nearestCampus.name,
            distance: calculateDistance(selected.lat, selected.lng, nearestCampus.lat, nearestCampus.lng).toFixed(1),
          }
        : null,
      alumni: nearestAlumni
        ? {
            name: nearestAlumni.name,
            distance: calculateDistance(selected.lat, selected.lng, nearestAlumni.lat, nearestAlumni.lng).toFixed(1),
          }
        : null,
    };
  };

  return (
    <Card className="w-full shadow-xl overflow-hidden">
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Filter className="h-4 w-4" /> Map Controls
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4 pt-0">
        {/* Filters Section */}
        <div className="space-y-4">
          <div>
            <div className="text-sm font-medium mb-2">Search Location</div>
            <div className="flex gap-2">
              <Input
                placeholder="Zip, city, state..."
                value={searchQuery}
                onChange={(e) => onSearchQueryChange(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && onSearch()}
              />
              <Button size="sm" onClick={onSearch}>
                Go
              </Button>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-sm mb-2">
              <span>Radius Filter</span>
              <span className="font-mono">{radiusMiles} miles</span>
            </div>
            <Slider
              value={[radiusMiles]}
              onValueChange={(value) => {
                const val = Array.isArray(value) ? value[0] : value;
                onRadiusChange(typeof val === 'number' ? val : 20);
              }}
              min={5}
              max={50}
              step={5}
              className="w-full"
            />
          </div>
        </div>

        {/* Details Section */}
        {selectedMarker && (
          <>
            <div className="-mx-6 border-t" />
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="font-semibold text-base">Church Details</div>
                <Button variant="ghost" size="sm" onClick={onClose}>
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <div className="space-y-3 text-sm">
                <div>
                  <div className="font-semibold text-lg">{selectedMarker.name}</div>
                  <div className="text-muted-foreground">{selectedMarker.address}</div>
                  {center && (
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {calculateDistance(selectedMarker.lat, selectedMarker.lng, center[0], center[1]).toFixed(1)} mi from center
                    </div>
                  )}
                </div>

                {selectedMarker.contact && (
                  <div>📞 {selectedMarker.contact}</div>
                )}
                {selectedMarker.website && (
                  <div>
                    <a
                      href={selectedMarker.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      🌐 Website
                    </a>
                  </div>
                )}

                {selectedMarker.description && (
                  <div>
                    <div className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Description</div>
                    <div className="text-sm bg-muted/50 p-3 rounded-md border border-border leading-relaxed whitespace-pre-wrap">
                      {selectedMarker.description}
                    </div>
                  </div>
                )}

                {selectedMarker.category === 'needs' && (
                  <div className="pt-2 border-t">
                    <div className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Nearest Churches</div>
                    {(() => {
                      const nearest = getNearestChurches(selectedMarker);
                      return (
                        <>
                          {nearest.campus && (
                            <div className="flex justify-between py-1">
                              <span className="text-green-600">
                                Campus: <span className="font-medium text-foreground">{nearest.campus.name}</span>
                              </span>
                              <span className="font-mono text-green-600">{nearest.campus.distance} mi</span>
                            </div>
                          )}
                          {nearest.alumni && (
                            <div className="flex justify-between py-1">
                              <span className="text-blue-600">
                                Alumni: <span className="font-medium text-foreground">{nearest.alumni.name}</span>
                              </span>
                              <span className="font-mono text-blue-600">{nearest.alumni.distance} mi</span>
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                )}

                {isAdmin && (
                  <Button size="sm" className="w-full" variant="outline" onClick={onManage}>
                    Manage in Admin Dashboard
                  </Button>
                )}
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
