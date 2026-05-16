import { NextResponse } from 'next/server';

function getSupabaseConfig() {
  const url =
    process.env.SUPABASE_URL ??
    process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  return { url, key };
}

export async function GET() {
  const { url, key } = getSupabaseConfig();

  if (!url || !key) {
    return NextResponse.json(
      { error: 'Supabase is not configured on the server' },
      { status: 503 }
    );
  }

  const query = new URLSearchParams({
    select:
      'id,name,address,city,state,postal_code,country,website,lat,lng,contact,description,category',
    is_active: 'eq.true',
    order: 'created_at.desc',
  });

  const response = await fetch(`${url}/rest/v1/church_markers?${query}`, {
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
    },
    next: { revalidate: 60 },
  });

  if (!response.ok) {
    const message = await response.text();
    return NextResponse.json(
      { error: message || 'Failed to load markers' },
      { status: response.status }
    );
  }

  const data = await response.json();
  return NextResponse.json(data);
}
