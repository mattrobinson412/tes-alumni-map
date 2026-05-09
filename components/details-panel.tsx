'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MapMarker } from '@/lib/types';
import { calculateDistance } from '@/lib/utils';
import { cn } from '@/lib/utils';

interface DetailsPanelProps {
  selectedMarker: MapMarker | null;
  markers: MapMarker[];
  isAdmin: boolean;
  center?: [number, number];
  className?: string;
  onClose: () => void;
  onManage: () => void;
}

export function DetailsPanel({
  selectedMarker,
  markers,
  isAdmin,
  center,
  className,
  onClose,
  onManage,
}: DetailsPanelProps) {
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
      campus: nearestCampus ? { 
        name: nearestCampus.name, 
        distance: calculateDistance(selected.lat, selected.lng, nearestCampus.lat, nearestCampus.lng).toFixed(1) 
      } : null,
      alumni: nearestAlumni ? { 
        name: nearestAlumni.name, 
        distance: calculateDistance(selected.lat, selected.lng, nearestAlumni.lat, nearestAlumni.lng).toFixed(1) 
      } : null,
    };
  };

  return (
    <Card className={cn("w-80 shadow-lg bg-background/80", className)}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-base">
          Church Details
          {selectedMarker && (
            <Button variant="ghost" size="sm" onClick={onClose}>✕</Button>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {selectedMarker ? (
          <>
            <div>
              <div className="font-semibold text-lg">{selectedMarker.name}</div>
              <div className="text-sm text-muted-foreground">{selectedMarker.address}</div>
              {center && (
                <div className="text-xs text-muted-foreground mt-0.5">
                  {calculateDistance(selectedMarker.lat, selectedMarker.lng, center[0], center[1]).toFixed(1)} mi from center
                </div>
              )}
              {selectedMarker.contact && <div className="text-sm mt-1">📞 {selectedMarker.contact}</div>}
              {selectedMarker.website && (
                <div className="text-sm mt-1">
                  <a href={selectedMarker.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">🌐 Website</a>
                </div>
              )}
            </div>
            
            {selectedMarker.description && (
              <div>
                <div className="text-xs uppercase tracking-widest text-muted-foreground mb-1 mt-3">Description</div>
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
                        <div className="text-sm flex justify-between py-1">
                          <span className="text-green-600">Campus: <span className="font-medium text-foreground">{nearest.campus.name}</span></span>
                          <span className="font-mono text-green-600">{nearest.campus.distance} mi</span>
                        </div>
                      )}
                      {nearest.alumni && (
                        <div className="text-sm flex justify-between py-1">
                          <span className="text-blue-600">Alumni: <span className="font-medium text-foreground">{nearest.alumni.name}</span></span>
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
          </>
        ) : (
          <div className="text-muted-foreground text-center py-8 text-sm">
            Click a marker on the map to view details and distances (for needs churches)
          </div>
        )}
      </CardContent>
    </Card>
  );
}
