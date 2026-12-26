# Uprooters Club

Formerly BizzingPath; the repository keeps the old name. The app lives at uprootersclub.com.

*The unwritten rules of American work nobody tells you.* A mobile-first web app that coaches
professionals raised outside the US — India, China, Germany, Japan, South Korea — to build careers in
American companies, with an "American door" for the Americans who work with them. Part of the Bizzing
family.

**Read [BUILD.md](BUILD.md) first** — it is the source of truth — then [CLAUDE.md](CLAUDE.md).

## Status

Phases 1 and 2 of BUILD.md §13 (content, the full lesson player), plus onboarding, the personal curriculum, the Presence Map, the Daily and recorded narration. Levels 0–4 are open; lessons that touch the law carry a footnote (`lib/content/signoff.ts`). See `content/_report.md` for the state of the content.

## Run it

```bash
npm install
npm run content          # docs/ → content/ (+ content/_report.md); fails on any error
npm run content:check    # validates content/ on disk and that it matches docs/
npm test                 # Vitest: converter, schemas, flags, tokens, privacy-by-schema
npm run build
npm run e2e              # Playwright on the built app, 390×844 and 1280×800
npm run dev              # http://localhost:3000 — /admin/content is the content browser
```

`content/` is generated. Never hand-edit it; change `docs/` and re-run `npm run content`.

## Environment

Copy `.env.example` to `.env.local`. Nothing is required to run the shell and the content browser.
Supabase keys switch on sign-in; `ADMIN_EMAILS` then decides who opens `/admin`. Without Supabase the
admin opens only in development (or with `ADMIN_OPEN=1` for a private preview).

## Layout

| Path | What |
|---|---|
| `docs/` | Source content (read-only): framework, 320 lesson packs, editions, research |
| `content/` | Generated JSON: `framework.json`, `index.json`, `packs/{LENS}/{LEVEL}/*.json`, `roleplays/*.json`, `_report.md` |
| `lib/content/` | Zod schemas, block tokenizer, pack and framework parsers, flags, loaders |
| `scripts/` | `convert-docs.ts`, `validate-content.ts` |
| `app/(app)/` | Today · Path · Practice · Tomorrow · Me |
| `app/admin/content/` | Internal pack browser with flags, gaps and the converter report |
| `lib/design/tokens.ts` | Brand tokens (mirrored in `app/globals.css`) |
| `supabase/migrations/` | Schema with RLS on every table (BUILD.md §8) |

## Live

**https://uprootersclub.com/** — a static site on GitHub Pages, like every Bizzing app.
`./deploy.sh` builds `out/` for the root of uprootersclub.com and publishes it to `gh-pages`; old `/BizzingPath` links are sent on by GitHub. Your lens and
place on the path are kept on the device. The server half (Supabase sign-in, the request-time
admin gate) is parked in `cloud/` for the cloud release. The content browser is local-only:
`ADMIN_BUILD=1 npm run build`, or `npm run dev`.
