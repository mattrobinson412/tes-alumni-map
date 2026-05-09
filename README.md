# TES Church Map

Interactive map displaying campus churches, alumni churches, and identified needs across the Expositors Seminary network.

## Features
- Toggleable map layers with Leaflet + React-Leaflet
- Mile-radius filtering from selected center
- Clickable popups with details
- Shadcn UI controls (toggles, sliders, dialogs)
- Mock Supabase-ready data layer + admin auth simulation
- Static export button for newsletter use
- Modular files with governing thoughts (<100 LOC where possible)

## Setup
1. Copy `.env.example` to `.env.local` and add your Supabase credentials
2. `bun install`
3. `bun run dev`

## Database
Create tables in Supabase matching `lib/types.ts` with RLS policies for authenticated users.

## Tech
Next.js 16 + React 19 + Tailwind + Shadcn (base-ui) + Leaflet + Supabase
