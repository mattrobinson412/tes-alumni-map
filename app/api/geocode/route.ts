import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { address } = await request.json();

    if (!address || typeof address !== 'string') {
      return NextResponse.json({ error: 'Address is required' }, { status: 400 });
    }

    // Use Nominatim (OpenStreetMap) for free geocoding
    // Note: Respect usage policy - 1 request per second, provide user agent
    const nominatimUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1&addressdetails=1`;

    const response = await fetch(nominatimUrl, {
      headers: {
        'User-Agent': 'TES-Church-Map-App/1.0 (contact@teschurch.com)',
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Geocoding failed: ${response.status}`);
    }

    const data = await response.json();

    if (!data || data.length === 0) {
      return NextResponse.json({ 
        error: 'No location found for this address. Please try a more specific address.' 
      }, { status: 404 });
    }

    const result = data[0];
    const addr = result.address || {};
    
    // Extract common location fields (Nominatim varies by region)
    const locationData = {
      city: addr.city || addr.town || addr.village || addr.county || '',
      state: addr.state || addr.region || '',
      postal_code: addr.postcode || addr.postal_code || '',
      country: addr.country || '',
    };

    return NextResponse.json({
      lat: parseFloat(result.lat),
      lng: parseFloat(result.lon),
      displayName: result.display_name,
      ...locationData,
      addressDetails: addr,
    });
  } catch (error) {
    console.error('Geocoding error:', error);
    return NextResponse.json({ 
      error: 'Failed to geocode address. Please try again.' 
    }, { status: 500 });
  }
}
