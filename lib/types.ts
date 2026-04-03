// Governing Thought: Shared types matching Supabase `church_markers` table (with PostGIS).
// Supports lat/lng + geography column for spatial radius queries.
// Keep simple and under 100 LOC.

// Core marker data shared across layers
export interface MapMarker {
  id: string;
  name: string;
  address: string;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string;
  website?: string;
  lat: number;
  lng: number;
  contact?: string;
  description?: string;
  category: 'campus' | 'alumni' | 'needs';
}

// Sample data for development (fallback; primary source is Supabase `church_markers` table)
export const mockMarkers: MapMarker[] = [
  {
    id: '1',
    name: 'Miami Campus Church',
    address: '123 Main St, Miami, FL',
    city: 'Miami',
    state: 'FL',
    postal_code: '33101',
    country: 'United States',
    website: 'https://tesmiami.org',
    lat: 25.7617,
    lng: -80.1918,
    contact: '(305) 555-0123',
    category: 'campus',
  },
  {
    id: '2',
    name: 'Alumni Church - Ft Lauderdale',
    address: '456 Ocean Dr, Ft Lauderdale, FL',
    city: 'Fort Lauderdale',
    state: 'FL',
    postal_code: '33301',
    country: 'United States',
    website: 'https://tesftl.org',
    lat: 26.1224,
    lng: -80.1373,
    contact: '(954) 555-0456',
    category: 'alumni',
  },
  {
    id: '3',
    name: 'Community Need - Overtown',
    address: '789 NW 2nd Ave, Miami, FL',
    city: 'Miami',
    state: 'FL',
    postal_code: '33136',
    country: 'United States',
    website: '',
    lat: 25.7833,
    lng: -80.2000,
    description: 'Food distribution and after-school program needed',
    category: 'needs',
  },
  // Add more as needed, centered around Miami
];

export type Category = 'campus' | 'alumni' | 'needs';

export interface ChurchMarker extends MapMarker {
  id: string;
  created_at?: string;
  updated_at?: string;
  created_by?: string;
}

export interface Admin {
  id: string;
  email: string;
  created_at?: string;
}
