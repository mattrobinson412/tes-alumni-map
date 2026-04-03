'use client';

// Governing Thought: Main church map application page (Supabase-integrated).
// Fetches from `church_markers` table with PostGIS geography for locations.
// Always shows all 3 categories (no toggles). Handles auth, search, radius filter/zoom/circles.
// Details panel + nearest distances for needs coming next. Modular controls + map.

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { MapMarker } from '@/lib/types';
import { mockMarkers } from '@/lib/types';
import { supabase } from '@/lib/supabase';
import { calculateDistance } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Layers, Filter, Edit3, Mail } from 'lucide-react';

const InteractiveMap = dynamic(
  () => import('@/components/interactive-map').then((mod) => mod.InteractiveMap),
  { ssr: false }
);

const CATEGORIES = ['campus', 'alumni', 'needs'] as const;

export default function ChurchMapPage() {
  const [visibleCategories, setVisibleCategories] = useState<Set<'campus' | 'alumni' | 'needs'>>(new Set(CATEGORIES));
  const [radiusMiles, setRadiusMiles] = useState(20);
  const [selectedMarker, setSelectedMarker] = useState<MapMarker | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [markers, setMarkers] = useState<MapMarker[]>(mockMarkers);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mapCenter, setMapCenter] = useState<[number, number]>([25.7617, -80.1918]);
  const [searchQuery, setSearchQuery] = useState('');
  const router = useRouter();

  // Fetch from Supabase (with PostGIS location support)
  useEffect(() => {
    const fetchMarkers = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('church_markers')
        .select('id, name, address, city, state, postal_code, country, website, lat, lng, contact, description, category')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Supabase fetch error:', error);
      } else if (data) {
        setMarkers(data as MapMarker[]);
        console.log(data)
      }
      setLoading(false);
    };

    fetchMarkers();

    // Auth state listener - only pre-created admins allowed
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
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
    <div className="min-h-svh bg-background">
      {/* Header */}
      <header className="border-b bg-card p-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center">
              <Layers className="h-4 w-4 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">TES Church Map</h1>
              <p className="text-sm text-muted-foreground">Campuses, Alumni & Needs</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="gap-1">
              <Filter className="h-3 w-3" /> {radiusMiles} mi
            </Badge>
            
            {isAdmin ? (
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
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="gap-2"
                  onClick={() => setDialogOpen(true)}
                >
                  <Edit3 className="h-4 w-4" />
                  Admin Login
                </Button>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Admin Login</DialogTitle>
                    <DialogDescription>
                      Sign in with an email from the admins table.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="py-4 space-y-4">
                    <div className="space-y-2">
                      <Input
                        type="email"
                        placeholder="Admin Email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                      <Input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                    </div>
                    <Button 
                      onClick={async () => {
                        if (!email || !password) {
                          alert('Please enter email and password.');
                          return;
                        }
                        const { error } = await supabase.auth.signInWithPassword({ 
                          email, 
                          password 
                        });
                        if (error) {
                          console.error('Sign in error:', error);
                          alert('Sign in failed: ' + error.message + '. Ensure the email is in the admins table and password is correct.');
                        } else {
                          setDialogOpen(false);
                          setEmail('');
                          setPassword('');
                          router.push('/admin');
                        }
                      }} 
                      className="w-full"
                    >
                      Sign In
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            )}

            {isAdmin && (
              <Badge variant="secondary" className="gap-1">
                ✓ Admin
              </Badge>
            )}

            <Button onClick={handleStaticExport} variant="outline" size="sm" className="gap-2">
              <Mail className="h-4 w-4" />
              Export for Newsletter
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-4 flex gap-4">
        {/* Controls Sidebar */}
        <Card className="w-72 h-fit shrink-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Layers className="h-5 w-5" /> Filters
            </CardTitle>
            <CardDescription>Search location • All churches from church_markers are displayed (radius is visual only)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Search by zip/city/state/country */}
            <div>
              <div className="text-sm font-medium mb-2">Search Location</div>
              <div className="flex gap-2">
                <Input
                  placeholder="Zip, city, state..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                />
                <Button size="sm" onClick={handleSearch}>Go</Button>
              </div>
            </div>

            {/* Radius Slider */}
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>Radius Filter</span>
                <span className="font-mono">{radiusMiles} miles</span>
              </div>
              <Slider
                value={[radiusMiles]}
                onValueChange={(value) => {
                  const val = Array.isArray(value) ? value[0] : value;
                  setRadiusMiles(typeof val === 'number' ? val : 20);
                }}
                min={5}
                max={50}
                step={5}
                className="w-full"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Visual radius from search location (all churches shown on map)
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Main Map */}
        <div className="flex-1 min-w-0">
          {loading ? (
            <div className="h-[600px] flex items-center justify-center border border-border rounded-xl bg-muted/50">
              Loading map data from Supabase...
            </div>
          ) : (
            <InteractiveMap
              markers={markers}
              visibleCategories={visibleCategories}
              radiusMiles={radiusMiles}
              center={mapCenter}
              onMarkerClick={setSelectedMarker}
            />
          )}
        </div>

        {/* Details Panel (right side) */}
        <Card className="w-80 h-fit shrink-0">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Church Details
              {selectedMarker && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setSelectedMarker(null)}
                >
                  ✕
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {selectedMarker ? (
              <>
                <div>
                  <div className="font-semibold text-lg">{selectedMarker.name}</div>
                  <div className="text-sm text-muted-foreground">{selectedMarker.address}</div>
                  {selectedMarker.contact && (
                    <div className="text-sm mt-1">📞 {selectedMarker.contact}</div>
                  )}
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
                  <Button 
                    size="sm" 
                    className="w-full" 
                    variant="outline"
                    onClick={() => router.push('/admin')}
                  >
                    Manage in Admin Dashboard
                  </Button>
                )}
              </>
            ) : (
              <div className="text-muted-foreground text-center py-8">
                Click a marker on the map to view details and distances (for needs churches)
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <footer className="border-t p-4 text-center text-xs text-muted-foreground max-w-7xl mx-auto">
        Built with Next.js + Shadcn + Leaflet + Supabase • Data editable by authenticated admins • 
        Static exports for newsletters
      </footer>
    </div>
  );
}
