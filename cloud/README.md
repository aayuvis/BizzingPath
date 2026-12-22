# Parked for the cloud release

Uprooters Club ships today as a static site on GitHub Pages, like every Bizzing app
(owner, Dec 2026: "later publish this as a fully cloud based app but for now keep it
like others"). These files are the server half, kept for that release and not built:

- `proxy.ts` — Supabase session refresh (goes back to the repo root)
- `auth/callback/route.ts`, `(auth)/sign-in/` — magic-link sign-in (back under `app/`)
- `admin.ts`, `AdminOnly.tsx` — the request-time admin gate (the content browser is
  build-time only now: `ADMIN_BUILD=1`, never published)

`supabase/migrations/` and `lib/supabase/` stay where they are.
To go cloud: drop `output: "export"` in next.config.ts, turn Cache Components back on,
move these back, and swap `lib/store.ts` (device) for Supabase progress.
