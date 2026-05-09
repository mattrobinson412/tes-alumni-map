'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapMarker } from '@/lib/types';

interface NeedsListCardProps {
  needsMarkers: MapMarker[];
  onMarkerClick: (marker: MapMarker) => void;
}

export function NeedsListCard({ needsMarkers, onMarkerClick }: NeedsListCardProps) {
  if (needsMarkers.length === 0) return null;

  return (
    <Card className="shadow-lg bg-background/70 w-full h-auto">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            Ministry Needs <Badge variant="destructive">{needsMarkers.length}</Badge>
          </CardTitle>
          <CardDescription className="text-xs">Churches that have reached out to the seminary with active ministry needs • Click to view on map</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 text-sm">
          {needsMarkers.map((marker) => (
            <div
              key={marker.id}
              onClick={() => onMarkerClick(marker)}
              className="rounded border hover:bg-muted cursor-pointer transition-colors p-2"
            >
              <div className="font-medium">{marker.name}</div>
              <div className="text-xs text-muted-foreground truncate">{marker.city}, {marker.state}</div>
              {marker.description && (
                <div className="text-xs mt-1 line-clamp-2 text-muted-foreground">{marker.description}</div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
