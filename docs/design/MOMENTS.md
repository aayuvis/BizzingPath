# Moments — how a busy professional finds time for Uprooters Club

The owner (21 Dec 2026): *"There must be driving mode with podcasts, coffee-break interactive sessions…
think how a professional will find time and maximize this app"* and *"there must be lots of content."*

A professional never has "time to learn". They have gaps: a drive, a coffee, a train, ten minutes
before a meeting, a quiet evening. Uprooters Club is built around those gaps. The user tells the app
**how much time they have and where they are**; the app hands them the right session, cut from the
same 320 lesson packs, and every session advances the same Path.

## The moments

| Moment | Time | Hands / eyes | What you get | Cut from |
|---|---|---|---|---|
| **Two minutes** (queue, elevator, between calls) | 2 min | one thumb | 2 phrases to say aloud, 1 quiz question, 2 before/after flips | the current pack, or due reviews |
| **Coffee break** | 3–5 min | one hand | 3 lesson cards, the comparison table or the story, 2 phrases, 1 before/after, 2 quiz questions — interactive, one per screen | the next unread part of the current pack |
| **Drive** | 15–30 min | **hands-free, eyes-free** | an audio episode: the hook, the cards, the story, then the phrases as *listen and repeat* with a pause to say them; auto-plays the next pack | the current pack and the next ones, read verbatim |
| **Commute** (train, plane, waiting room) | 10–15 min | reading | a whole lesson: hook → cards → back home vs here → story → quiz | the current pack |
| **Evening rehearsal** | 5–8 min | voice | the pack's signature role-play with an AI persona, scored on the law | the pack's role-play |
| **Before a meeting** | 60 s | either | Tomorrow prep: a plan, five phrases, a rehearsal | Tomorrow (BUILD.md §6.5) |
| **Weekend** | 20–30 min | sitting down | checkpoint review, the week's assignment logged, a role-play retry, one story collection | the week's packs |

**Guided by default:** Today shows one primary button (continue where you left off) and, under it,
"How much time do you have?" — the moments above as one row of choices. The app remembers which
moments a user uses at which hours and offers the likely one first (on device; nothing about
location is collected — the user taps "Drive", the app never detects driving).

## The Daily (owner, 21 Dec 2026: "still very very dry to use everyday")

About 90 seconds, different every day, first on Today and playable there (`lib/daily.ts`, `components/daily/`).
1. **Lands or falls flat** — seven lines from the before/after pairs; swipe, tap or arrow keys.
2. **Comeback** — a colleague says the role-play's curveball; answer out loud in eight seconds, then see the
   lesson's strong answer and rate yourself. No microphone: nothing is heard or kept.
3. **The case** — a composite story, a beat at a time, then its lesson.

It selects lesson text and never writes any. Private lessons, whole lessons under legal review, visas and politics
stay out. One go a day, the last seven days shown, and an empty day is just empty: no streaks. It does not move the
Presence Map, which only follows evidence from lessons and work.

## Voices

`lib/speech/clips.ts` lists every line read aloud (cards, stories, phrases, lesson titles, comebacks) with one narrator and one
voice per colleague's portrait. `tools/voice/record.py` records them in en-US with Gemini, transcribes each one back and
leaves out any that does not match its text; the device's own en-US voice covers those. Text changed → rerun both tools.

## Drive mode (the podcast)

- **Safety first:** a full-screen dark player with four huge targets (play/pause, back 15 s, next
  segment, end), no reading, no typing, no quiz taps; the screen stays awake. Nothing asks for a
  look at the screen. Voice answers to spoken questions come with the voice phase (BUILD.md Phase 5).
- **Episodes are the packs, read verbatim** — nothing is invented for audio. A pack is about 5–9
  minutes aloud; a drive plays the current pack, then the next ones on the Path, as one continuous
  show with a spoken title between packs.
- **Listen and repeat:** each phrase is spoken, then a silence long enough to say it back.
- **Progress counts:** a pack listened to in full marks its *cards and story* heard; the quiz and the
  role-play still wait for an interactive moment (a drive alone never makes an item "Learn"-complete).
- **Audio** is recorded, in American English (owner, 21 Dec 2026): see "Voices" below. Still to come: a **private podcast feed** per user (so episodes play in
  CarPlay / Android Auto through any podcast app) needs hosted audio and is an owner decision.
- **Two formats, one decision for the owner:** (a) *Lesson audio*, the pack read as written — ships
  with zero new text; (b) *Drive Time*, a two-voice conversational show built around each law with the
  founder's stories — new scripts, so they are drafted for the owner's review, never shipped unread.

## How much content there is

Counted from `content/` (all five lenses; one user sees one lens, plus an optional second):

| Unit | All lenses | Per lens |
|---|---:|---:|
| Lesson packs | 320 | 64 |
| Lesson cards | 1,821 | ≈ 364 |
| Phrases to say | 1,825 | ≈ 365 |
| Quiz questions | 1,600 | 320 |
| Before / after rewrites | 959 | ≈ 192 |
| Back home vs here rows | 1,308 | ≈ 262 |
| Daily drills | 1,088 | ≈ 218 |
| Stories | 320 | 64 |
| Role-plays (scored) | 317 | ≈ 63 |
| Words | 344,165 | ≈ 69,000 |
| **Listening time (at 150 wpm)** | **≈ 2,300 min** | **≈ 460 min** |

Per lens that is about **90 coffee breaks**, **70 drives** and **60 evening rehearsals** before a
single unit repeats — before Word Lab, Tomorrow prep, the editions and the tools. The composer
(`lib/sessions/compose.ts`) cuts these sessions from the packs; it never writes text.

## Later (owner decisions)

- The private podcast feed and hosted audio (vendor + storage).
- *Drive Time* scripts (new writing, founder voice).
- Calendar-aware suggestions (needs calendar access and a privacy review).
- Apple Watch / widget "two minutes" card.
