'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { MapMarker } from '@/lib/types';
import { mockMarkers } from '@/lib/types';
import { supabase } from '@/lib/supabase';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Layers, Filter, Edit3, Mail, HelpCircle, Search, List, ExternalLink } from 'lucide-react';
import { calculateDistance } from '@/lib/utils';
import { NeedsListCard } from '@/components/needs-list-card';
import { AdminLoginDialog } from '@/components/admin-login-dialog';
import { HelpDialog } from '@/components/help-dialog';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Separator } from '@/components/ui/separator';

const InteractiveMap = dynamic(
  () => import('@/components/interactive-map').then((mod) => mod.InteractiveMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-full min-h-[300px] animate-pulse rounded-xl bg-muted" aria-hidden />
    ),
  }
);

const VISIBLE_CATEGORIES = new Set(['campus', 'alumni', 'needs'] as const);

export default function ChurchMapPage() {
  const [radiusMiles, setRadiusMiles] = useState(20);
  const [selectedMarker, setSelectedMarker] = useState<MapMarker | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [markers, setMarkers] = useState<MapMarker[]>(mockMarkers);
  const [markersLoading, setMarkersLoading] = useState(true);
  const [markersError, setMarkersError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [mapCenter, setMapCenter] = useState<[number, number]>([26.9292, -80.0878]);
  const [searchQuery, setSearchQuery] = useState('');
  const [detailsDrawerOpen, setDetailsDrawerOpen] = useState(false);
  const [needsDrawerOpen, setNeedsDrawerOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const controller = new AbortController();

    const fetchMarkers = async () => {
      setMarkersLoading(true);
      setMarkersError(null);

      try {
        const res = await fetch('/api/markers', { signal: controller.signal });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error ?? `Failed to load markers (${res.status})`);
        }
        const data = (await res.json()) as MapMarker[];
        setMarkers(data);
      } catch (err) {
        if (controller.signal.aborted) return;
        const message = err instanceof Error ? err.message : 'Failed to load markers';
        console.error('Marker fetch error:', err);
        setMarkersError(message);
      } finally {
        if (!controller.signal.aborted) {
          setMarkersLoading(false);
        }
      }
    };

    fetchMarkers();

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return;

    const { data: authListener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user?.email) {
        const { data } = await supabase
          .from('admins')
          .select('id')
          .eq('email', session.user.email)
          .single();
        setIsAdmin(!!data);
      } else {
        setIsAdmin(false);
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=1`
      );
      const data = await res.json();
      if (data && data[0]) {
        const newCenter: [number, number] = [
          parseFloat(data[0].lat),
          parseFloat(data[0].lon)
        ];
        setMapCenter(newCenter);
        setSearchQuery(''); // Clear after search
      } else {
        alert('Location not found. Try city, zip, or state.');
      }
    } catch (err) {
      console.error('Geocode error:', err);
      alert('Search failed. Check connection.');
    }
  };

  const handleStaticExport = () => {
    // Simple static export for newsletter - could generate HTML snippet
    const exportData = {
      title: 'TES Church Map - Miami Area',
      markers,
      radius: radiusMiles,
      generated: new Date().toISOString(),
    };
    console.log('Static export ready for newsletter:', exportData);
    alert('Static HTML snippet generated! Check console. Link to full map: https://yourdomain.com/map');
  };

  const needsMarkers = markers.filter(m => m.category === 'needs');

  const handleNeedsMarkerClick = (marker: MapMarker) => {
    setSelectedMarker(marker);
    setMapCenter([marker.lat, marker.lng]);
    setNeedsDrawerOpen(false);
    setDetailsDrawerOpen(true);
  };

  // Open details drawer when a marker is selected from the map
  useEffect(() => {
    if (selectedMarker) {
      setDetailsDrawerOpen(true);
    }
  }, [selectedMarker]);

  // Get nearest campus and alumni within 120 miles
  const getNearestChurches = (selected: MapMarker) => {
    const MAX_DISTANCE = 120;
    const campusMarkers = markers.filter(m => m.category === 'campus' && m.id !== selected.id);
    const alumniMarkers = markers.filter(m => m.category === 'alumni' && m.id !== selected.id);

    let nearestCampus: { name: string; distance: string } | null = null;
    let nearestAlumni: { name: string; distance: string } | null = null;

    // Find nearest campus within 120 mi
    for (const m of campusMarkers) {
      const dist = calculateDistance(selected.lat, selected.lng, m.lat, m.lng);
      if (dist <= MAX_DISTANCE && (!nearestCampus || dist < parseFloat(nearestCampus.distance))) {
        nearestCampus = { name: m.name, distance: dist.toFixed(1) };
      }
    }

    // Find nearest alumni within 120 mi
    for (const m of alumniMarkers) {
      const dist = calculateDistance(selected.lat, selected.lng, m.lat, m.lng);
      if (dist <= MAX_DISTANCE && (!nearestAlumni || dist < parseFloat(nearestAlumni.distance))) {
        nearestAlumni = { name: m.name, distance: dist.toFixed(1) };
      }
    }

    return { campus: nearestCampus, alumni: nearestAlumni };
  };

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <header className="border-b bg-card p-2 md:p-3 flex-shrink-0 px-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-2 md:gap-3">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center">
              <Layers className="h-4 w-4 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-semibold tracking-tight">TES Ministry Map</h1>
              <p className="text-xs md:text-sm text-muted-foreground">Campuses, Alumni &amp; Needs</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 md:gap-3 flex-wrap">
            <Badge variant="outline" className="gap-1 text-xs md:text-sm">
              <Filter className="h-3 w-3" /> {radiusMiles} mi
            </Badge>

            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => setHelpOpen(true)}
              aria-label="Help & how to use"
            >
              <HelpCircle className="h-4 w-4" />
            </Button>
            <HelpDialog open={helpOpen} onOpenChange={setHelpOpen} />
            
            {/* {isAdmin ? (
              <Button 
                variant="default" 
                size="sm" 
                className="gap-2"
                onClick={() => router.push('/admin')}
              >
                <Edit3 className="h-4 w-4" />
                Admin Dashboard
              </Button>
            ) : (
              <>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="gap-2"
                  onClick={() => setDialogOpen(true)}
                >
                  <Edit3 className="h-4 w-4" />
                  Admin Login
                </Button>
                <AdminLoginDialog open={dialogOpen} onOpenChange={setDialogOpen} />
              </>
            )} */}

            {isAdmin && (
              <Badge variant="secondary" className="gap-1">
                ✓ Admin
              </Badge>
            )}
            <Button variant="outline" size="sm" className="gap-2" onClick={() => window.open('https://tesalumnivoice.substack.com', '_blank')}>
              <ExternalLink className="h-4 w-4" />
              Visit newsletter
            </Button>
          </div>
        </div>
      </header>

      {/* Map + overlays (responsive) */}
      <div className="relative flex min-h-0 flex-1 w-full overflow-hidden bg-muted/50">
        <InteractiveMap
          markers={markers}
          visibleCategories={VISIBLE_CATEGORIES}
          radiusMiles={radiusMiles}
          center={mapCenter}
          onMarkerClick={setSelectedMarker}
        />

        {markersLoading && (
          <div className="pointer-events-none absolute inset-0 z-[5] flex items-center justify-center bg-background/40 backdrop-blur-[1px]">
            <div className="rounded-lg border bg-background/95 px-4 py-2 text-sm shadow-md">
              Loading churches…
            </div>
          </div>
        )}

        {markersError && !markersLoading && (
          <div className="absolute bottom-4 left-4 right-4 z-[5] mx-auto max-w-md rounded-lg border border-destructive/30 bg-background/95 px-4 py-2 text-sm text-destructive shadow-md">
            Could not refresh church data. Showing cached markers.
          </div>
        )}

        {/* Top search / filter bar (Redfin style) */}
        <div className="absolute top-4 left-4 right-4 z-10 max-w-4xl mx-auto">
          <div className="bg-background/95 backdrop-blur-md border rounded-2xl shadow-xl p-3 flex flex-col md:flex-row gap-3 items-center">
            {/* Search */}
            <div className="flex-1 flex items-center gap-2 w-full">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search city, zip, or state..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="border-0 focus-visible:ring-0 flex-1 h-9"
              />
              <Button size="sm" className="h-9 px-4" onClick={handleSearch}>Go</Button>
            </div>

            {/* Radius */}
            <div className="flex items-center gap-3 w-full md:w-auto">
              <div className="text-sm text-muted-foreground whitespace-nowrap">Within</div>
              <div className="flex items-center gap-2 w-40">
                <Slider
                  value={[radiusMiles]}
                  onValueChange={(v) => {
                    const val = Array.isArray(v) ? v[0] : v;
                    setRadiusMiles(typeof val === 'number' ? val : 20);
                  }}
                  min={5}
                  max={50}
                  step={5}
                />
                <Badge variant="outline" className="w-14 justify-center">{radiusMiles} mi</Badge>
              </div>
            </div>

            {/* Needs list trigger */}
            <Button
              variant="secondary"
              size="sm"
              className="gap-2 h-9"
              onClick={() => setNeedsDrawerOpen(true)}
            >
              <List className="h-4 w-4" /> Needs
            </Button>
          </div>
        </div>

        {/* Details Drawer (opens on map marker click) */}
        <Drawer
          open={detailsDrawerOpen}
          onOpenChange={(open) => {
            setDetailsDrawerOpen(open);
            if (!open) {
              setSelectedMarker(null);
            }
          }}
        >
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Church Details</DrawerTitle>
              <DrawerDescription>
                {selectedMarker?.category?.toUpperCase()} • {selectedMarker?.city}, {selectedMarker?.state}
              </DrawerDescription>
            </DrawerHeader>

            {selectedMarker && (
              <div className="p-4 space-y-5 text-sm max-h-[62vh] overflow-auto">
                <div>
                  <div className="font-semibold text-xl">{selectedMarker.name}</div>
                  <div className="text-muted-foreground">{selectedMarker.address}</div>
                  {mapCenter && (
                    <div className="text-xs text-muted-foreground mt-1">
                      {calculateDistance(selectedMarker.lat, selectedMarker.lng, mapCenter[0], mapCenter[1]).toFixed(1)} mi from center
                    </div>
                  )}
                </div>

                {selectedMarker.contact && <div>📞 {selectedMarker.contact}</div>}
                {/* {selectedMarker.website && (
                  <a href={selectedMarker.website} target="_blank" className="text-blue-600 hover:underline">🌐 Visit website</a>
                )} */}

                {selectedMarker.description && (
                  <div className="bg-muted/50 p-3 rounded border text-muted-foreground">
                    {selectedMarker.description}
                  </div>
                )}

                <Separator />

                <div>
                  <div className="font-medium mb-2">Nearest Churches (within 120 mi)</div>
                  {(() => {
                    const nearest = getNearestChurches(selectedMarker);
                    return (
                      <div className="space-y-1 text-sm">
                        <div>
                          {nearest.campus ? (
                            <span>
                              <span className="text-green-600">Campus:</span> {nearest.campus.name} ({nearest.campus.distance} mi)
                            </span>
                          ) : (
                            <span className="text-muted-foreground">No campus within 120 mi</span>
                          )}
                        </div>
                        <div>
                          {nearest.alumni ? (
                            <span>
                              <span className="text-blue-600">Alumni:</span> {nearest.alumni.name} ({nearest.alumni.distance} mi)
                            </span>
                          ) : (
                            <span className="text-muted-foreground">No alumni within 120 mi</span>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                <div className="pt-4">
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      setDetailsDrawerOpen(false);
                      // Could navigate to full page or expand
                      if (isAdmin) router.push('/admin'); else window.open(selectedMarker.website || 'mailto:' + selectedMarker.contact, '_blank');
                    }}
                  >
                    {isAdmin ? 'Edit in Admin Dashboard' : 'Learn more'}
                  </Button>
                </div>
              </div>
            )}

            <DrawerClose asChild>
              <Button variant="ghost" className="mt-4 w-full">Close</Button>
            </DrawerClose>
          </DrawerContent>
        </Drawer>

        {/* Ministry Needs List Drawer */}
        <Drawer open={needsDrawerOpen} onOpenChange={setNeedsDrawerOpen}>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Ministry Needs</DrawerTitle>
              <DrawerDescription>Churches with active needs — tap to view on map</DrawerDescription>
            </DrawerHeader>
            <div className="p-4 max-h-[65vh] overflow-y-auto pb-8">
              <NeedsListCard
                needsMarkers={needsMarkers}
                onMarkerClick={handleNeedsMarkerClick}
              />
            </div>
          </DrawerContent>
        </Drawer>
      </div>

      {/* Ministry Needs - full width, mobile friendly */}
      {/* <div className="relative w-full mx-auto p-4 border-t bg-background">
        <NeedsListCard
          needsMarkers={needsMarkers}
          onMarkerClick={handleNeedsMarkerClick}
        />
      </div> */}
     
    </div>
  );
}
