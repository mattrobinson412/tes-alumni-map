// Governing Thought: Supabase client setup per https://supabase.com/docs/guides/auth/server-side/nextjs (uses publishable key).
// Supports RLS for secure editing of church/needs data.

import { createBrowserClient } from '@supabase/ssr';

export const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY!,
);

// Example tables to create in Supabase:
// - church_markers (id, name, address, city, state, postal_code, country, lat, lng, contact, description, category, created_by)
// Use RLS policies tied to auth.uid()

// For real-time: supabase.channel()...
