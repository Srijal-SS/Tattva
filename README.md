# Tattva

A scenario-first learning layer beyond academics for Indian children aged **10–14**, covering **Values**, **Culture**, **Civic Sense**, and **Life Skills**.

Children meet a real everyday situation, make a choice, see who it affects, compare perspectives, discover the principle (with cited sources and optional curated resources), write a private on-device reflection, and take on a real-world challenge.

## Stack

- **Framework:** Next.js 16 (App Router) with React 19 & TypeScript
- **Styling & Motion:** Tailwind CSS v4 (design tokens in [app/globals.css](app/globals.css)), `framer-motion`, `lucide-react`
- **Backend:** Supabase Auth + Postgres (`@supabase/ssr`, `@supabase/supabase-js`) behind a dual-mode context ([lib/demo-context.tsx](lib/demo-context.tsx)) that falls back cleanly to `localStorage` demo mode when unauthenticated

## Getting Started

1. Copy `.env.example` to `.env.local` and fill in your Supabase URL and publishable key (optional—without it, the app runs in browser-local demo mode):
   ```bash
   cp .env.example .env.local
   ```
2. Install dependencies and run the dev server:
   ```bash
   npm install
   npm run dev
   ```
3. Open [http://localhost:3000](http://localhost:3000).

## Commands

```bash
npm run dev     # Start local dev server
npm run lint    # Run ESLint
npm run build   # Build production bundle
```
