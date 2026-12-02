# Tattva

A scenario-first learning layer beyond academics for Indian children aged **10–14**: Values, Culture, Civic Sense, and Life Skills.

Children meet a real everyday situation, make a choice, see who it affects, compare perspectives, discover the principle (plus curated resources and sources), write a private on-device reflection, and take on a real-world challenge.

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

## Documentation

- [CLAUDE.md](CLAUDE.md) & [AGENTS.md](AGENTS.md) — project conventions and agent notes
- [PRODUCT.md](PRODUCT.md) — audience, principles, and privacy commitments
- [DESIGN.md](DESIGN.md) — "illustrated field journal" visual and motion system
- [FEATURES.md](FEATURES.md) — MVP scope and feature status
- [SKILLS.md](SKILLS.md) — content sourcing, scenario authoring, and library rules
