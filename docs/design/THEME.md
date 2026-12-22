# Uprooters Club design theme — "Performance"

The owner's direction (21 Dec 2026): the earlier "Meridian" look still read as Claude in its text and text
placement; they chose **Performance** — the language of a training app: data first, big numbers, tight type,
high-contrast blocks, one bold accent. Where this file and BUILD.md §10 disagree on look, this file wins.

## Rules

1. **Numbers lead.** A count, a score or minutes is the largest thing in its block (`.stat`); its label is small.
2. **Titles are huge, condensed, uppercase**, set tight (0.98). No subtitle under a title.
3. **Blocks, not outlines.** Cards are solid `surface` on black, no hairline borders, no shadows.
4. **One accent.** Volt marks the primary action, progress and "now". Nothing decorative is volt.
5. **No explainer copy.** A screen never describes itself or how it works.
6. **Never:** cream or beige, terracotta, serif headlines, gold rules, eyebrow-headline-subtitle stacks, sparkles.

## Colour (dark only) — `lib/design/tokens.ts`, mirrored in `app/globals.css`

| Token | Value | Use |
|---|---|---|
| `bg` / `night` | `#0A0B0D` / `#000000` | page / navigation |
| `surface`, `surfaceMuted` | `#141619`, `#1D2024` | blocks, controls |
| `ink`, `inkMuted` | `#F4F5F6`, `#9CA3AD` | text |
| `line` | `#2A2E35` | dividers inside a block, chart grid |
| `accent`, `accentInk` | `#D4FF3F`, `#0A0B0D` | action, progress, now |
| `lensTint` | `#1A2110` | the block that matters most in a list |
| `danger` | `#FF7A7A` | erase; the answer that was not picked up here |

## Type

- **Barlow Condensed 700**, uppercase: titles and numbers. **Inter Tight**: everything you read, 17 px minimum.
- `.tag`: 0.72rem, 700, uppercase, wide — labels only.
- Lesson text and quotations are always sentence case in Inter Tight; only titles and questions are condensed.

## The Presence Map (`components/presence/PresenceMap.tsx`, `lib/presence.ts`)

Six skills on a hexagon. The **dashed outline is the start**, labelled an estimate from the onboarding taps;
the **solid volt shape is now**. Now moves only on evidence: a lesson finished, its questions right, a challenge
logged done, a checkpoint rated higher 30 days on. Minutes in the app move nothing. Below it, the level ladder.
Which lesson builds which skill, and which lessons answer which situation, is `lib/onboarding/config.ts` (owner review).

## The brand

- **Wordmark:** set by the app — "Bizzing" ink, "Path" volt. Never drawn by a model.
- **Mark:** the painted rising route, mapped to volt, white and black by `tools/art/process.py` (`performance()`).

## Photography (Gemini)

Real-looking professionals of many backgrounds — including people from India, China, Germany, Japan
and Korea and Americans of every background — in real US office settings. Ordinary modern business
dress, no costumes, no stereotyped gestures, no flags. The owner's camera spec for every portrait:
**Leica M11, 50 mm Summilux, f/1.4, ISO 150, bokeh balls, light from the top right or top left,
hyper-realistic people, varied backgrounds.** No text, logos or readable screens in any image.

Every photo is AI-generated, and the app says so once, where photos are credited (Me → About).
Prompts live in `tools/art/gen.py`; raw output in `tools/art/raw/` (gitignored) is **looked at before
it ships**, then `tools/art/process.py` writes `public/art/*.webp`.

## UX — guided, for busy people (the owner, 21 Dec 2026: "UI and UX is critical")

Uprooters Club is a **guided, interactive** coach for people with no spare time. Every screen answers
"what do I do now?" before anything else.

1. **One next step.** Each screen has exactly one primary action (the volt button), in the bottom
   third on a phone. Everything else is secondary (outline or text). Today leads with that step:
   *Continue: <lesson> · 4 min left*.
2. **Say the cost up front.** Every unit shows its time ("6 min", "2-minute drill") before you start, and
   finishes in 2–5 minutes. Progress is always visible (a thin bar on top of a lesson).
3. **Guide, don't menu.** The app proposes; the user can always choose otherwise. Never open on a list
   of 64 things — open on the one that matters today, with the rest a tap away.
4. **Interrupt-safe.** Leave at any moment, come back to the exact screen. No "are you sure?".
5. **Thumb first, keyboard too.** Primary actions reachable one-handed at 390 px; every action works by
   keyboard on desktop (Enter = primary, Esc = back, arrows step through cards).
6. **Instant feedback.** Taps respond in under 100 ms; quiz feedback under 1 s; nothing blocks on the
   network that could be shown first (text-first loading).
7. **Calm density.** One idea per screen, 17 px body, generous spacing — but no empty decoration. A busy
   executive reads the headline and the button; everything else supports them.
8. **Gentle progress, no games.** Weekly activity and mastery rings; no streak-loss shame, no
   leaderboards, no confetti.

## Inside a lesson (the owner, 21 Dec 2026: "still very bland")

- **A lesson happens somewhere.** Each item has one scene (`tools/art/scenes.py` → `public/art/scene-<item>.webp`), behind
  the words on a phone and in its own half on a desktop; it moves a little with every screen (`components/lesson/Stage.tsx`).
- **Its level's colour** replaces volt inside the lesson.
- **Something to do every two cards.** Before/after pairs are a pick between two lines; "they say / they mean" tables are
  guess-then-tap; comparisons and stories come a beat at a time; the role-play faces a person, on a clock, no microphone.
- **Words keep their order and spelling.** `lib/lesson/shape.ts` only lays them out: first sentence large, a spoken line as a
  bubble, "(1) (2) (3)" as steps.
