'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { MapMarker } from '@/lib/types';
import { mockMarkers } from '@/lib/types';
import { supabase } from '@/lib/supabase';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Layers, Filter, Edit3, Mail } from 'lucide-react';
import { FiltersCard } from '@/components/filters-card';
import { DetailsPanel } from '@/components/details-panel';
import { NeedsListCard } from '@/components/needs-list-card';
import { AdminLoginDialog } from '@/components/admin-login-dialog';

const InteractiveMap = dynamic(
  () => import('@/components/interactive-map').then((mod) => mod.InteractiveMap),
  { ssr: false }
);

export default function ChurchMapPage() {
  const [radiusMiles, setRadiusMiles] = useState(20);
  const [selectedMarker, setSelectedMarker] = useState<MapMarker | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [markers, setMarkers] = useState<MapMarker[]>(mockMarkers);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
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

  const needsMarkers = markers.filter(m => m.category === 'needs');

  const handleNeedsMarkerClick = (marker: MapMarker) => {
    setSelectedMarker(marker);
    setMapCenter([marker.lat, marker.lng]);
  };

  return (
    <div className="min-h-svh bg-background">
      {/* Header */}
      <header className="border-b bg-card p-2">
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

      {/* Full-viewport map with flush overlay cards */}
      <div className="relative w-full h-[calc(100vh-4rem)] overflow-hidden border-t border-border bg-muted/50">
        {loading ? (
          <div className="h-full flex items-center justify-center">Loading map data from Supabase...</div>
        ) : (
          <InteractiveMap
            markers={markers}
            visibleCategories={new Set(['campus', 'alumni', 'needs'])}
            radiusMiles={radiusMiles}
            center={mapCenter}
            onMarkerClick={setSelectedMarker}
          />
        )}

        {/* Overlay: Filters flush left (top) - does not block bottom-right zoom */}
        <div className="absolute top-20 left-4 z-10">
          <FiltersCard
            radiusMiles={radiusMiles}
            searchQuery={searchQuery}
            onRadiusChange={setRadiusMiles}
            onSearchQueryChange={setSearchQuery}
            onSearch={handleSearch}
          />
        </div>

        {/* Overlay: Details flush right (top) */}
        <div className="absolute top-20 right-4 z-10">
          <DetailsPanel
            selectedMarker={selectedMarker}
            markers={markers}
            isAdmin={isAdmin}
            onClose={() => setSelectedMarker(null)}
            onManage={() => router.push('/admin')}
          />
        </div>

        {/* Overlay: Needs flush bottom, leaves space right for map zoom controls */}
        <div className="relative bottom-0">
          <NeedsListCard
            needsMarkers={needsMarkers}
            onMarkerClick={handleNeedsMarkerClick}
          />
        </div>
      </div>

     
    </div>
  );
}
