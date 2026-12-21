# BizzingPath design theme — "Meridian"

The owner's direction (21 Dec 2026): **design it non-Claude.** BUILD.md §10's brief stands — premium
executive, a private bank or a serious business publication, calm, one idea per screen, no mascots,
flags, chess pieces or crowns — but the first build's warm cream paper and soft serif read as Claude.
Meridian replaces it. Where this file and BUILD.md §10 disagree on colour or type, this file wins.

## The idea

A meridian is the line you navigate by: the path, measured. The look is **midnight and chalk with a
cobalt signal and a thin line of brass** — a bank's annual report, a flight deck at night, a
well-cut navy suit. Cool, exact, confident. Never cosy.

## Never (what made it read as Claude)

- No cream, beige, parchment or "warm paper" backgrounds. Backgrounds are cool chalk white or midnight.
- No terracotta, clay, coral or orange as an accent.
- No soft bookish serif for headlines. Headlines are a geometric sans, set tight.
- No everything-rounded, pillowy cards. Corners are small (6–10 px); edges are hairlines.
- No hand-drawn, sketchy or illustrated spot art. Imagery is photographic.
- No chat-bubble motifs or a sparkle/asterisk icon for anything AI.

## Colour

| Token | Light | Dark | Use |
|---|---|---|---|
| `bg` | `#F4F6FA` chalk | `#060B16` midnight | page |
| `surface` | `#FFFFFF` | `#0D1526` | cards, rails |
| `surfaceMuted` | `#E9EDF4` | `#152038` | selected rows, wells |
| `ink` | `#0A1630` midnight ink | `#E8EDF6` | text |
| `inkMuted` | `#4B5873` | `#9AA7BF` | secondary text (AA on all surfaces) |
| `line` | `#D5DCE7` | `#22304A` | hairlines |
| `accent` | `#1F4FD1` cobalt | `#7EA2FF` | the ONE action colour: buttons, links, current tab |
| `accentInk` | `#FFFFFF` | `#060B16` | text on accent |
| `brass` | `#A8803A` | `#C9A45E` | a detail only — rules, the mark, a level's thin underline. Never text, never a button |
| `night` | `#0A1630` | `#0A1630` | the hero band behind photography, in both modes |
| `lensTint` | `#EAF0FB` | `#111D35` | lens-specific blocks |

Pillars (L3–L4, white text on each, AA): Clarity `#2453A6` · Power `#8C2F45` · Network `#1E6B5A` ·
Execution `#8A5A12` · Strategy `#4F3E8F`.

## Type

- **Headlines: Sora** (geometric sans), weight 600, tracking −0.02em, tight leading (1.1).
- **Body and UI: Inter**, 17 px minimum on phones (§10), 1.55 leading.
- Eyebrows: Inter 12–13 px, weight 600, uppercase, tracking 0.12em, `inkMuted`, with a 16 px brass rule
  before them.
- Numbers (scores, levels): Inter tabular figures.

## Shape and motion

- Radius 8 px for cards, 6 px for inputs and chips, full-round only for avatars and rings.
- 1 px hairlines; no drop shadows on light, a single soft shadow on overlays only.
- Motion is short (150–200 ms), ease-out, and off under reduced motion.

## The brand

- **Wordmark:** "BizzingPath" set in Sora 600 by the app — never drawn by an image model (models letter
  badly). "Bizzing" in `ink`, "Path" in `accent`.
- **Mark:** a Gemini-made emblem — an abstract ascending path in cobalt and brass on midnight, no letters.
  Used for the app icon, favicon and the rail. Processed by `tools/art/process.py`.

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

BizzingPath is a **guided, interactive** coach for people with no spare time. Every screen answers
"what do I do now?" before anything else.

1. **One next step.** Each screen has exactly one primary action (the cobalt button), in the bottom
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
