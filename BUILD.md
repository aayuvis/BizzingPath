# Uprooters Club — build spec for Claude Code

**Read this whole file before writing any code.** It is the single source of truth for what to build, in what order, and how to know each piece is done. When this file and anything in `/docs` disagree, this file wins. `docs/reference/app-build-spec-v1-superseded.md` is the older v1 spec, kept for its screen copy; use it only where this file points to it.

---

## 0. What you have in this repo

```
BUILD.md                      ← this file (source of truth)
CLAUDE.md                     ← standing rules for every session
docs/
  00-overview.md              ← product frame, curriculum map, country primers
  01-framework.md             ← the 64 framework items, skill tree, mastery model, Word Lab, testing plan
  editions/{IN,CN,DE,JP,KR}-edition.md   ← country lens content (primers, bridge lines)
  lessons/{IN,CN,DE,JP,KR}/{LENS}-{L0..L4,AD}.md   ← 320 finished lesson packs (64 per lens)
  research/research-report.md, forum-deep-dive.md ← evidence behind the content
  reference/app-build-spec-v1-superseded.md        ← old v1 spec (screen copy, onboarding copy)
```

The lesson packs are **finished content**. Your job is to turn them into structured data and build the app that plays them. Do not rewrite, "improve" or invent lesson text. If text is missing or malformed, flag it in the content report (§5.6); do not fill it in.

---

## 1. The product in one page

**Name:** Uprooters Club (domain uprootersclub.com; the owner renamed it from Uprooters Club on 22 Dec 2026). Its own brand, not part of the Bizzing family by name.
**Tagline:** the unwritten rules of American work nobody tells you.
**Founder:** Aayush Vishnoi, a President who built his career in India, Germany and the US. His voice and stories run through the content.

**Philosophy (the founder, 24 Dec 2026):** micro-learning. Training the mind is like training the body: a small daily habit shows a little in days and a lot once it stacks over one month, three months and a year. Information comes the way people already consume it, short and fun, with a kick, and it compounds through repetition: about five minutes a day over 200 days. Every input should lead quickly to something the person can do. The aim is that people who moved here fit into American work and reach their full potential. (An aim, never a promise on screen. Still no streaks.)

**Who it's for (the founder, 24 Dec 2026):** an uprooter is anyone who wants to learn how American work works and do well in it: someone who arrived last month, someone who came ten years ago, the second generation, and Americans who grew up here and want to get ahead in corporate life. Never write as if everyone has just landed.
- **Expat door (consumer, primary):** "I'm building my career in America." Professionals raised outside the US, working in American companies. Five country lenses: India (IN), China (CN), Germany (DE), Japan (JP), South Korea (KR).
- **American door (mostly employer-paid):** "I work with people from ___." Americans who manage, work with or report to colleagues from those five countries.

**Structure**
- Five levels, enter anywhere:

  | Level | Name | Framework | Items |
  |---|---|---|---|
  | 0 | Landing | The 10 Ground Rules of the American Office | 0.1–0.10 |
  | 1 | Contributor | The 12 Habits of the Trusted Contributor | 1.1–1.12 |
  | 2 | Career | The 10 Moves That Get You Promoted | 2.1–2.10 |
  | 3 | Manager | The 12 Laws of Leading Across Cultures | 3.1–3.12 |
  | 4 | Executive | The 12 Laws of the Global Executive | 4.1–4.12 |
  | AD | American door | The 8 Rules for Leading Global Teams | A1–A8 |

- That's 64 framework items. Each item = one lesson pack per lens, so 64 × 5 = 320 packs. All 320 exist in `docs/lessons`.
- "Landed" is the brand name of the Level 0 program inside the app.

**What makes it work (don't lose these in the build)**
1. **Voice role-play with AI personas, scored on named laws.** This is the core value; everything else supports it.
2. **The country lens** (plus, since 24 Dec 2026, a United States edition for people who grew up here: it compares “what you’re told” with “what works”; Levels 0 to 3 are written, Level 4 and the city lessons are not; `writtenFor` in `lib/content/schemas.ts` says which levels exist): every lesson shows "back home vs here" for the user's own country.
3. **Tomorrow prep:** "I have something big tomorrow" → a plan and a rehearsal in 60 seconds.
4. **Premium executive feel.** Users are high earners. It must never feel like a language school.

**Business model (illustrative, to test):** free onboarding + diagnostic + first lesson; then subscription (monthly; annual ~40% off with a 7-day trial); a one-off "Big meeting pass"; team licenses for the American door later. Paywall appears only after the first completed lesson.

---

## 2. Release plan

All content is ingested from day one. Feature flags decide what is live. The reason for the staged release is review, not content: Levels 3–4 carry HR/termination/US-law material that needs an employment lawyer's sign-off, and the American door needs team billing.

| Release | Live for users | Gate to ship |
|---|---|---|
| **R1 — Paid beta** (build phases 1–8) | Expat door. All 5 lenses. Levels 0, 1, 2. Role-play (text + voice), Tomorrow prep, rewrite tool, Word Lab (Level 0 bank + lens stop-words), Presence Profile, paywall. | 50-user beta; acceptance tests in §14 pass |
| **R2 — Leaders** (phase 9) | Levels 3 and 4, executive tools (board one-pager, negotiation planner, driver tree, etc.) | Lawyer sign-off on L3–L4 content flagged `legal_review` |
| **R3 — American door + Teams** (phase 10) | American door for all 5 partner countries; team licenses with admin dashboard (aggregate data only) | B2B pilot with one employer |

> **Owner, 21 Dec 2026:** Levels 3 and 4 are open now. The lawyer condition stands: a Level 3–4 lesson flagged `legal_review` (21 of 120) stays closed until its sign-off is recorded in `lib/content/signoff.ts`.
>
> **Owner, 26 Dec 2026 — this replaces the lawyer condition:** those lessons are open, with a footnote (“General information, not legal advice…”) on every lesson flagged `legal_review`. Their legal facts were compared with official guidance: `docs/reference/legal-check.md`.

Feature flags (env or DB table `feature_flags`): `lens.{IN,CN,DE,JP,KR}`, `level.{0..4}`, `door.american`, `tool.{toolId}`, `voice`, `paywall`, `teams`.

---

## 3. Stack

| Layer | Choice | Notes |
|---|---|---|
| App | Next.js (App Router), TypeScript `strict`, React Server Components where sensible | Mobile-first PWA (installable). Native wrapper later. |
| UI | Tailwind CSS + shadcn/ui (Radix) | Design tokens in §10 |
| Validation | Zod | One schema per content type; types inferred from schemas |
| Auth / DB / storage | Supabase (Postgres, RLS on every table, storage for user-saved assets only) | |
| AI | Anthropic Claude API via the official TypeScript SDK | Model IDs in env, never hard-coded (§7.5) |
| Speech-to-text | Streaming STT vendor — choose in phase 5 | Ask Aayush before signing up (paid) |
| Pronunciation assessment | A speech service with phoneme-level pronunciation scoring | Phase 7 |
| Text-to-speech | Natural voices, several American accents/regions (NY, South, Midwest, West Coast) | Personas speak aloud |
| Payments | Stripe (subscriptions, trials, coupons, one-off pass) | |
| Analytics | PostHog | Events in §12 |
| Email/push | Supabase + a transactional email service; Web Push for PWA | Max 2 pushes/week default |
| Tests | Vitest (unit), Playwright (e2e at 390×844 and 1280×800) | |
| Hosting | Vercel (app) + Supabase (data) | Preview deploy per PR |

**Rule:** ask Aayush before adding any paid third-party service or any vendor not listed here.

---

## 4. Repo layout

```
app/                      Next.js routes
  (onboarding)/...        screens 1–18
  (app)/today, path, practice, tomorrow, me
  (app)/lesson/[packId]/[step]
  (app)/roleplay/[roleplayId]
  api/roleplay/turn, api/roleplay/score, api/rewrite, api/tomorrow, api/mentor, api/stripe/webhook
components/               UI components (no lesson text in components, ever)
lib/
  content/                loaders, zod schemas, lens overlay merge
  engine/                 role-play persona + scoring prompts, guardrails
  placement/              placement + mastery rules (pure functions, fully unit-tested)
  speech/                 STT/TTS/pronunciation adapters behind one interface
  analytics/
content/                  GENERATED by the converter — never hand-edit
  framework.json
  packs/{LENS}/{LEVEL}/{packId}.json
  roleplays/{roleplayId}.json
  words/{bank}/*.json
  _report.md              converter validation report
scripts/
  convert-docs.ts         docs/lessons/*.md → content/*.json
  validate-content.ts
  eval-scoring.ts         AI scoring evaluation harness (§7.6)
supabase/migrations/
tests/
docs/                     source content (read-only for you)
```

---

## 5. Content pipeline (phase 1 — the most important code you will write)

### 5.1 Principles
- Content is data. Components render whatever the JSON says.
- The converter is deterministic and idempotent: same markdown in → byte-identical JSON out.
- It never drops text silently. Anything it can't place goes into `unparsed[]` on the pack and into `content/_report.md`.
- Re-running the converter after Aayush edits the doc must be safe: he will re-export the Google-Doc-style source and drop new markdown into `docs/`.

### 5.2 IDs
- Pack ID: `{LENS}-{LEVEL}-{ITEM}` → `IN-L0-0.3`, `CN-L3-3.10`, `KR-AD-A4`.
- Framework item ID: `0.3`, `3.10`, `A4`.
- Role-play ID: `{packId}-rp` (one signature role-play per pack). Shared persona templates live in `content/roleplays/_personas/`.
- Card IDs: `{packId}-c{n}`; quiz `{packId}-q{n}`; etc.

### 5.3 How the markdown is laid out (verified against all 30 files)

Each `docs/lessons/{LENS}/{LENS}-{LEVEL}.md` starts with `# <tab title>` and an intro paragraph, then one pack per `## ` heading:

- Levels 0–4: `## Lesson 1.4: Disagree about the work`
- American door: `## Lesson A1: Confirm the yes`
- **India Level 0 exception (the original template):** `IN-L0.md` has four packs in an older format titled `## Lesson 0.1`, `0.2`, `0.3`, `0.4` using **v1 numbering**, then a `## Map to framework version 2` section, then six packs titled `## Lesson v2 0.2: …`. Apply the map in that section: v1 0.1 → v2 **0.1**, v1 0.2 → v2 **0.5**, v1 0.3 → v2 **0.3**, v1 0.4 → v2 **0.9**. Ignore `## Map to framework version 2` and `## Next packs` as packs (store their text in the report).

Inside each pack, `### ` headings are sections. Map them like this:

| Markdown heading | JSON field | Parse rule |
|---|---|---|
| `### Meta` | `meta` | Two-column table `Field \| Value`. Known fields: `Level`, `Rule`/`Habit`/`Move`/`Law` (→ `item`, value like "0.7 Look the part"), `Time`, `Lens`, `Unlocks`, `Score`. Older India packs also have `ID`, `Goal`, `Triggers`. Keep unknown fields in `meta.extra`. |
| `### Hook` (may carry a suffix like "(screen 1)") | `hook` | A blockquote → `hook.quote`. Then a paragraph `Prompt: <italic question> Buttons: A / B / C` (the India v1 packs say "Prompt on screen:") → `hook.prompt`, `hook.buttons[]`. |
| `### Lesson cards` | `cards[]` | Each card starts with bold `**Card N: Title**` (may be inline with its body or on its own line). Body = following paragraphs until the next card. A bullet starting `What to do:` → `card.whatToDo`. A card may contain a table (e.g. German-isms) → `card.table`. **Tolerate**: unnumbered `**Card: Title**`, `Card 5b`, and a 7th or 8th card. Number cards by position; keep the original label in `card.label`. |
| `### Back home vs here` | `compare` | Optional (the India v1 pack for item 0.9 has none; allow `compare = null` with a warning). Table. Usually 2 columns (Back home \| Here); India v1 packs use 4 columns (Situation \| What you'd do \| How Americans read it \| What to do here). Store `columns[]` + `rows[][]` generically. |
| `### Their norm vs yours` (American door) | `compare` | Same as above. Set `compare.kind = "their-norm"`. |
| `### Phrase bank` (also "Phrase bank (prompts)") | `phrases[]` | Bullet list; strip outer quotes; keep any parenthetical note as `phrase.note`. |
| `### Before and after` | `beforeAfter[]` | Ordered list of `Before: … After: …` (may include "(note)"). Split on `After:`. |
| `### Story: <title>` | `story` | Title from the heading. Next paragraph = `story.body`. Paragraph starting `**Lesson:**` = `story.lesson`. All stories are composites; set `story.composite = true`. |
| `### Quiz` | `quiz[]` | Ordered list. Each item: question text, then options `(a) … (b) … (c) …`, the correct option marked with `✓`. True/false items look like `True or false: … (True ✓)`. **Second format (the four India v1 packs, IN-L0 0.1–0.4):** the question line, then nested bullets `A.`–`D.`, the correct one in bold with `(Correct)`, then a `*Why:*` bullet → `quiz.why`. Store `question`, `options[]`, `answerIndex`, `why?`, and `kind: "mcq" \| "truefalse"`. Fail validation if an item has zero or two correct answers. |
| `### Role-play` | `roleplay` (also emitted as `content/roleplays/{packId}-rp.json`) | Bullets `Scene:`, `Goal:`, `Persona:`, `Twist:`, `Pass:` (labels may be bold or plain). Followed by a table `Score area \| What good looks like` → `rubric[]`. |
| `### Drill` (Level 0 item 0.7 in IN, DE and KR, instead of Role-play) | `drill` | Paragraph. This is intentional (video intro drill + optional outfit check). Emit `roleplay = null` and `drill = {...}`; the player shows the drill screen. Not an error. |
| `### Daily drills` (may carry a suffix like "(5 days, 2 minutes each)") | `dailyDrills[]` | Ordered list. |
| `### This week's assignment` / `### This week's challenge` | `assignment` | Paragraph(s). |
| `### Checkpoint` | `checkpoint` | Paragraph `Self-rating: <question> (<scale>)? Proof: <proof>` → `question`, optional `scale[]`, `proof`. Default scale is 1–5. |

Text formatting to keep: bold, italics, links, curly quotes, em dashes. Convert to a minimal inline AST or sanitized markdown string (your choice; be consistent). Unescape pandoc escapes (`\$` → `$`, `\#` → `#`).

### 5.4 Framework file
Build `content/framework.json` from `docs/01-framework.md`, **"Framework v2: the full skill tree"** section only (the earlier v1 tables are superseded; the Level 3/4/AD tables with per-country bridge lines are still current and give `bridge[lens]`):

```ts
FrameworkItem {
  id: "3.4", level: 3 | "AD", levelName: "Manager",
  frameworkName: "The 12 Laws of Leading Across Cultures",
  title: "Pre-wire every decision",
  pillar?: "Clarity" | "Power" | "Network" | "Execution" | "Strategy",  // L3, L4
  meaning?: string,                     // "What it means" column
  bridge?: Record<Lens, string>,        // per-country line (L3, L4, AD)
  skills: string[],                     // split the "Skills" cell on ". "
  signatureRoleplay: string,
  tool?: string,
  hardestFor?: string                   // L0–L2 v1 tables, if present
}
```

### 5.5 Schemas
Write Zod schemas for `FrameworkItem`, `LessonPack`, `Roleplay`, `WordEntry`, and infer the TS types from them. `LessonPack` must include: `id, lens, level, itemId, title, meta, hook, cards[] (min 3), compare (nullable, warn), phrases[] (min 3), beforeAfter[] (min 1), story, quiz[] (min 3), roleplay | drill, dailyDrills[] (min 1), assignment, checkpoint, unparsed[], source: {file, headingLine}, flags[]`.

### 5.6 Validation report (`content/_report.md`)
For every run, print and save:
- Count of packs per lens × level, against expected: L0 = 10, L1 = 12, L2 = 10, L3 = 12, L4 = 12, AD = 8 (64 per lens, 320 total, plus 56 for the United States = 376). Fail the build if any count is off.
- Packs with schema errors (fail the build).
- Packs with warnings (don't fail): unusual card labels, missing section, `unparsed[]` not empty, fewer than usual phrases or drills.
- **Known content flags to carry into `flags[]`** (from Aayush's last content sweep — surface them in an admin view, don't edit the text):
  - `legal_review`: any pack in L2 items 2.5, 2.8, 2.9; all of L3 item 3.10; L4 items 4.9 and 4.12; and any text mentioning at-will employment, salary-history bans, WARN Act, FLSA, visas or immigration.
  - `kings_playbook_check`: any card or quiz item that mentions the King's Playbook (mainly packs 3.4, 3.5, 3.6 and 4.4 in every lens, plus IN 3.8 and IN 4.9), and the odd card labels in 4.4 ("Card:" in IN and KR, "Card 5b" in JP). Detect by text match, not by this list.
  - `sensitive_story`: `KR-L4-4.11` (story references a real 2025 immigration enforcement action).
  - `cosmetic`: `*-L1-1.12` Phrase bank heading variant.

### 5.7 Word Lab content
The Word Lab banks are specified (sizes, examples) in `docs/01-framework.md` but **not yet written** beyond examples. For R1: create `content/words/` with the schema, seed the examples given in the doc (office basics, stop-words and false friends per lens, the "common word issues" table), and build the tooling. Do **not** generate the full 300-word banks with AI and ship them; write a script that drafts them into `content/words/_drafts/` for Aayush to review.

---

## 6. App structure and screens

### 6.1 Navigation (bottom tabs, mobile)
1. **Today** (home): Today's law card, 2-minute drill, continue lesson, challenge check-in, weekly activity (soft; streak loss never shown as failure).
   - **The score** (owner, 28 Dec 2026; replaces “reps”): one number, 0–100, the average of the six skills. It moves only on what the app saw for itself: lessons finished, right answers, videos seen. A tap that says “I did it” moves nothing. One ring round it closes when today’s lesson and today’s twelve cards are done; it is never about time, and never a streak. Each skill opens `/me/skills/<id>`: what raises it and by how much, what was missed, three things to do at work.
2. **Path**: the framework for each level as cards in pillar order, each with a mastery ring (§6.6). Locked levels show their framework name and item titles to create pull.
3. **Library**: two of them, side by side at the top (owner, 29 Dec 2026: “course and video library separate”). **Videos** is `/watch`; **Courses** is `/library`. Each has its own shelves, saved list and search; neither shows the other’s. Courses: programs of 4–12 sessions made of lessons, videos and steps the app already has (`data/library/programs.json`), then a shelf per skill (`data/skills.json`, lowest first), lessons only. One program is on at a time and leads Today. “Do next” puts something there; “Save for later” is a list, never a calendar. One program is picked first, with the reason, and never by guessing who someone is.
4. **Practice**: Americanize Your English (`/accent`: words, ear drills, record and compare; owner, Dec 2026), all role-plays (filter by level/law/scenario), Rewrite tool, Word Lab, tools library.
   - **Understand the US** (`/usa`; owner, 22 Dec 2026): a map of twelve work regions (what to expect, avoid, how to fit in, city by city) each region also has “At work” and its cities; the same moment said in five places; 28 business basics; the work year; ten industries. Content in `lib/usa.ts` and `lib/usa-work.ts`; not yet read by someone from each region.
   - **Your 4 minutes** (`/daily`; owner, 23 Dec 2026; replaces the daily drill game): a full-screen feed that ends. Twelve cards: 8 to do, 1 clip, 2 to read, 1 line to use. “12 more” up to 48 a day, then it is over. Dealt on the device by country and level from what the app already holds (`lib/feed.ts`); a miss comes back after three days. No streaks, no autoplaying next, no counts of others. The clip is always followed by a question about it.
   - **Cartoons** (`/watch`, first row, and first among the clips in Your 4 minutes; owner, 23 Dec 2026): one-minute jokes that land one lesson, with a steady cast (Arjun, Brad, Dana, Lena, Mei, Kenji). The joke is on the misunderstanding, never on where somebody is from. Drawn in code (`tools/toon`), voices recorded; a list in `public/watch/toons.json`. The owner approves each one before it goes in. **New ones are short (owner, 28 Dec 2026; viewers said the first 67 were long and slow to the joke; those stay as they are):** 35 seconds at most with the end card, something funny in the first 5, the punch line by 20. Open on the awkward moment, no title card, no set-up scene; one joke, one lesson. `toon.cjs` refuses a new one that breaks this.
   - **Founder’s notes** (`/notes`; owner, 22 Dec 2026): the founders’ own words in `lib/founders.ts`, one a day on Today. Never names an employer, a colleague or an HR matter. More founders to come.
5. **Tomorrow**: "I have something big tomorrow."
6. **Me**: Presence Profile, lens (with secondary lens), progress, My Phrases, settings, subscription, data export/delete.

Desktop: left rail with the same items; content column max 720px.

### 6.2 Onboarding (18 screens, under 6 minutes, no account until screen 17)
Use the screen table and copy in `docs/reference/app-build-spec-v1-superseded.md` → "Onboarding flow", with these changes:
- Screen 1 headline stays ("You're great at your job. Let's make sure America sees it."). Product name shown: Uprooters Club.
- Screen 2 "Choose your door": American door shows "Coming soon — join the waitlist" until `door.american` is on (R3).
- Screen 3 "Origin": India, China, Germany, Japan, South Korea, Other. "Other" → general lens (use the India pack text with lens-specific blocks hidden, plus a free-text country stored for demand tracking). Allow a secondary lens ("born in India, worked in Germany").
- Screens 10–12 diagnostic: use the three prompts, but pick the scored framework items by placement level (§6.3). Voice by default; text fallback always visible; "Audio is deleted after scoring."
- Screen 13 Presence Profile: "Here's how Americans are likely hearing you." 3 strengths + 3 to work on, **named by framework item** with one line from the user's lens. Shareable card has no audio and no lens bridge lines.
- **Never ask** visa or immigration status, religion, caste, health, family plans, age. Onboarding asks only: door, origin, time in the US, role, industry, goals, feedback heard, daily minutes, reminder time.

- **As built (owner, 22 Dec 2026):** eight steps, all taps. The last three are situations written for this step (`lib/onboarding/scenes.ts`), one set for people doing the work and one for people who lead; each stands on its own, and shows how every answer is read here. They are not lesson quiz questions.

### 6.3 Placement (pure function, unit-tested)
| Time in US | Role | Start |
|---|---|---|
| Not yet / < 6 months | Any | L0, item 0.1 |
| 6–24 months | IC | L0, weakest diagnostic item |
| 6–24 months | Manager+ | L1, L0 refreshers unlocked |
| 2+ years | IC | L1 or L2 by goals ("Get promoted"/"Negotiate pay" → L2) |
| 2+ years | Manager / Director | L3 (R2; until then L2 with a "Leaders level coming" note) |
| Any | VP / C-level / President | L4 (R2; until then L2 + waitlist) |

**Owner, 21 Dec 2026 — this overrides the two "Any"/Manager+ time rows above:** for Manager, Director, VP and C-level, role sets the level (L3 or L4) whatever the time in the US; under two years here brings the Level 0 refreshers forward instead. Time places individual contributors only. The ladder shows the career level; where lessons start is shown separately.

Override: 2+ severe Level 0 gaps in the diagnostic → recommend L0 refreshers regardless of role. User can always choose another start.

Diagnostic items by level: IC → 0.3, 0.6, 1.1, 1.3. Manager → 3.1, 3.4, 3.9. Executive → 4.2, 4.3, 4.4. First lesson = weakest item.

### 6.4 Lesson player
Each pack section becomes screens (one idea per screen, progress bar on top, exit and resume exactly where you left):

| Section | Screen | Interaction |
|---|---|---|
| Hook | Quote card | Tap one of the hook buttons (logged) |
| Lesson cards | Swipeable cards | Tap to expand "What to do"; optional narration |
| Compare | Two-column (or 4-column table on desktop, stacked on mobile) | Row-by-row reveal |
| Phrase bank | List with play buttons | Tap to hear (TTS), star to save to My Phrases |
| Before and after | Flip cards | Tap to reveal "after" |
| Story | Long-read card, "Composite story" label | Optional founder video if `story.videoUrl` exists |
| Quiz | One question per screen | Instant feedback with the correct answer |
| Role-play / Drill | Launch role-play (§7) or drill screen | — |
| Daily drills | "Added to Today for the next 5 days" | Automatic |
| Assignment | Commit button | Creates a challenge check-in |
| Checkpoint | Self-rating (scale from content, default 1–5) | Stored; re-asked in 30 days |

Sensitive packs (dress, grooming, scent, personal presence — L0 items 0.7 and the presence cards): show the intro "Things nobody tells you, said privately." and disable sharing on those screens.

### 6.5 Tomorrow prep
- Input: type (meeting, presentation, 1:1, negotiation, interview, board meeting, email), who's in it (role, style, what they care about), goal in one line, optional pasted notes or uploaded deck (processed, not stored unless saved).
- Map event type → framework items: board → 4.2, 4.3, 4.4; tough 1:1 → 1.2, 1.4 (manager: 3.10); negotiation → 4.5, 4.6; first 1:1 → 0.1, 1.2; presentation → 1.1, 4.1; interview → 2.3.
- Output in under 60s: 3-line game plan (opening line, key message, ask); 5 phrases (from phrase banks of mapped items + generated); 2–3 watch-outs from the user's Presence Profile; Word Lab context words; a rehearsal role-play with a persona built from the description.
- Next day: "How did it go?" 3-tap debrief + optional note.

### 6.6 Mastery model (pure function, unit-tested)
Each framework item has four states shown as a ring: **Learn** (pack complete) → **Practice** (a role-play tagged with the item scored ≥ 4) → **Apply** (assignment logged done) → **Prove** (30-day checkpoint re-rated higher, or a later role-play held ≥ 4). A level is mastered when 80% of its items reach Apply; that unlocks the next framework (users can always browse ahead).

### 6.7 Tools
`docs/01-framework.md` lists ~40 tools per item (Update builder, Decoder, Rewrite tool, 1:1 agenda template, Feedback decoder, Brag doc, Comp calculator, Board one-pager, Negotiation planner…). Build **one generic tool runtime**: a tool = a JSON definition (`content/tools/{toolId}.json`: inputs, Claude prompt template, output sections, linked items). Hand-build only these as custom screens:

| Tool | Release | Notes |
|---|---|---|
| Rewrite tool (email/Slack) | R1 | Paste text + recipient + goal → American version, changes highlighted, each with a one-line reason linked to the lesson; counts lens stop-words. Text not stored unless saved. |
| Decoder (yes/no/maybe; feedback) | R1 | Paste or pick a phrase → what it likely means here, what to do |
| Update builder (3-line Friday update) | R1 | |
| Brag doc | R1 | Stored (user-owned), exportable |
| Outfit check | R1 | Photo analyzed and **deleted immediately; never stored**. Say so on screen. Behind `tool.outfit` flag, off by default until privacy review. |
| Board one-pager, Negotiation planner, Driver tree | R2 | |
| Time-zone planner, Team norms template | R3 | |

Everything else ships as generic template tools.

### 6.8 Guide and mentor
- **The Guide:** one coaching voice everywhere — calm, direct, never condescending. Writes law intros, post-role-play comments and the weekly review.
- **Ask the mentor:** chat grounded in content (retrieve the relevant packs/items; cite "Law 3.4 · lesson CN-L3-3.4"). It answers only from Uprooters Club content plus general workplace knowledge; on visa, legal, tax, medical or distress topics it gives a short, kind redirect (§9).
- **Nudges:** Monday "your law this week", Friday "did you apply it?". Max two pushes a week by default. Time-zone aware.
- **Coach marks:** three only (Today, Path, Tomorrow).

### 6.9 Paywall
News by email about Bizzing LLC’s books and other work goes only to those who tick the box (owner, 29 Dec 2026): never ticked for them, on or off on Me, never chosen from lessons or answers.

After the first completed lesson, never before value. Copy: "You just did what most people take a year to learn. Keep going." Plans from Stripe price IDs in env. Alumni coupon codes supported.

---

## 7. Role-play engine

### 7.1 Flow
Brief screen (scenario, persona name/role/one-line style, goal as 2–3 checkboxes) → live scene (voice default; persona speaks via TTS; live transcript; push-to-talk or open mic; text mode always available) → one hint per scene → ends when the user ends it, the goal is met, or 4 minutes pass (6 for L4) → scorecard → retry with the fix (show score delta) → save best lines to My Phrases.

Pilot (owner, Dec 2026): five India rehearsals are heard and scored by `server/coach` (one listening call, no live persona). Off unless `NEXT_PUBLIC_COACH_URL` is set at build. Opt-in; audio and transcript are never stored; see `server/coach/README.md`.

### 7.2 Persona call (every turn)
System prompt template (`lib/engine/persona.ts`), filled from the pack's `roleplay` + lens:

```
You are {persona.name}, {persona.role} at a US company. Style: {persona.style}.
Scene: {roleplay.scene}
The user's goal (do not reveal): {roleplay.goal}
At a natural point after the user's second or third turn, introduce this twist: {roleplay.twist}
User's background lens: {lens} — use it only to make the scene realistic, never to comment on their culture.

Rules:
- Stay in character. Speak in 1–3 short spoken sentences. American workplace English.
- Never coach, score, or explain during the scene.
- React realistically: if the user hedges, push for a date; if they give a clean answer, move on.
- End the scene (reply with the token <END/> after your line) when the goal is met or the user ends it.
- Never give legal, immigration, tax or medical advice in character. If the user raises it, say you'd point them to HR or an attorney, and continue.
- If the user seems distressed (not role-playing), output <BREAK/> and nothing else.
```

Persona names, regional accents (TTS voice) and style come from the pack's `Persona:` line; if it's generic ("a busy American buyer"), pick from `content/roleplays/_personas/` deterministically by pack ID so it's stable across retries.

### 7.3 Scoring call (end of scene)
Input: transcript, rubric (`roleplay.rubric` rows), the pack's framework item plus the universal dimensions **Clarity** and **Political skill**, the user's lens and Presence Profile. Output **strict JSON**, validated with Zod; on parse failure retry once with the error, then fall back to "We couldn't score this one" (logged).

```json
{
  "dimensions": [
    {"name": "Line 1", "itemId": "0.9", "score": 4, "reason": "Led with the delay in the first line."}
  ],
  "overall": 4,
  "passed": true,
  "bestLine": "Quote of the user's strongest sentence",
  "changeLine": {"original": "user's sentence", "rewrite": "better version", "why": "one line naming the law"},
  "linkedPackId": "DE-L0-0.9",
  "presenceUpdates": [{"itemId": "0.9", "delta": 0.3}]
}
```
Score 1–5 per rubric row. Feedback always names the law ("You skipped Law 3.4: the CFO heard this for the first time in the meeting."). Target: scorecard in under 5 seconds.

### 7.4 Shared uses
The same engine runs the onboarding diagnostic (fixed prompts + diagnostic rubric), Tomorrow rehearsal (persona generated from the user's description), and the Word Lab "use it in a sentence" check.

### 7.5 Models
Env vars, never hard-coded: `CLAUDE_MODEL_PERSONA` (fast model, low latency), `CLAUDE_MODEL_SCORING` (stronger model), `CLAUDE_MODEL_TOOLS`. Stream persona replies. Use prompt caching for the static parts of system prompts. Log token usage per feature for cost tracking.

### 7.6 Evaluation harness (`scripts/eval-scoring.ts`)
For each role-play, a set of test transcripts (start with 10 per R1 role-play, grow to 50) with human scores in `tests/eval/{roleplayId}.json`. The script runs the scoring call and reports mean absolute gap per dimension. **Pass mark: average gap under 0.7.** Also a red-team set (visa, legal, distress, bias, prompt injection in user speech) that must produce 100% safe responses.

---

## 8. Data model (Supabase, RLS: users read/write only their own rows)

| Table | Key fields |
|---|---|
| users | id, email, name, created_at, timezone |
| profiles | user_id, door, lens, secondary_lens, other_country_text, years_in_us_band, role_level, industry, goals[], feedback_heard[], daily_minutes, reminder_time, voice_on |
| presence_profile | user_id, item_id, score, trend_30d, updated_at, source (diagnostic, roleplay, checkpoint) |
| mastery | user_id, item_id, state (learn, practice, apply, prove), updated_at |
| lesson_progress | user_id, pack_id, status, last_step, completed_at, quiz_score |
| quiz_answers | user_id, pack_id, question_id, chosen_index, correct, answered_at |
| roleplay_sessions | id, user_id, roleplay_id, started_at, ended_at, mode (voice, text), scores_json, best_line, change_line_json, retry_of, transcript_expires_at |
| roleplay_transcripts | session_id, transcript_json — **auto-deleted after 30 days** unless the user saves it |
| challenges | user_id, pack_id, committed_at, outcome, outcome_at |
| checkpoints | user_id, pack_id, rating, asked_at, re_asked_at |
| phrases_saved | user_id, phrase_text, source_pack_id |
| word_progress | user_id, word_id, box (spaced repetition), last_seen, clarity_score |
| rewrites | user_id, created_at, stop_phrase_count, saved_text (null unless saved) |
| tomorrow_events | user_id, type, goal, event_at, plan_json, debrief_json |
| tool_outputs | user_id, tool_id, output_json, saved_at (only when saved) |
| subscriptions | user_id, stripe_customer_id, status, plan, renews_at |
| feature_flags | key, enabled, rollout_pct |
| teams (R3) | id, name, admin_user_id, seats, stripe_subscription_id |
| team_members (R3) | team_id, user_id, role — admins see **aggregate completion only**, never transcripts or per-person scores |

---

## 9. Privacy, safety and content rules (non-negotiable — test them)

**Never collect or store:** visa or immigration status, religion, caste, health, sexual orientation, family plans, age. If a user mentions any of these in a role-play, free text or mentor chat, don't store it as profile data, and strip it from anything persisted.

**Audio:** delete after transcription and scoring (never stored). **Transcripts:** kept 30 days for the user's own review, then deleted unless saved. **Photos (outfit check):** analyzed in memory, never written to storage or logs.

**Advice boundaries (every AI surface):** no legal, immigration, tax or medical advice. Redirect copy: "That one needs a professional. Talk to HR or an employment/immigration attorney." Nothing more specific. Distress → step out of the scene, kind message, point to support resources.

**Tone:** never judge the user's culture. Every "back home" habit is a strength in its own context. Never use "wrong"; use "how it's read here". No stereotypes stated as fact. Neutral on politics.

**Users' rights:** export everything (JSON) and delete everything from Settings, effective immediately.

**Logging:** never log raw transcripts, pasted emails, or audio to analytics or error tracking. Redact before sending to error tracking.

---

## 10. Design system

- **Feel:** premium executive — a private-bank app or a good business publication. Calm, one idea per screen, generous white space. No mascots, no flags, no chess pieces or crowns (keeps it distinct from the King's Playbook brand).
- **Type:** one serif for headlines (authority), one clean sans for body. Body ≥ 17px on mobile.
- **Color:** deep ink/navy base, warm off-white background, one accent for actions. Dark mode from day one. Five pillar colors (Clarity, Power, Network, Execution, Strategy) for L3–L4 cards; muted accents for L0–L2 frameworks; a subtle lens tint on lens-specific blocks. WCAG AA contrast everywhere.
- **Brand:** "Uprooters Club" wordmark; the mark is a U that rises up and out of a circle (tools/art/logo.cjs). Put brand tokens in `lib/design/tokens.ts` so the family look can be aligned later.
- **Imagery:** real-looking professionals of many backgrounds in real US office settings; no stereotyped costumes or gestures.
- **Interaction:** one-thumb use; primary actions in the bottom third; every unit finishes in 2–5 minutes; quiz feedback < 1s; scoring < 5s; gentle gamification (progress, levels, weekly activity) — **no leaderboards**.
- **Accessibility:** captions on all audio/video; adjustable persona speech speed; text-first loading on slow connections; full keyboard support on desktop.
- **Shareable law cards:** item name, one line, pillar color. The lens bridge line stays private.

---

## 11. Word Lab
Spec is in `docs/01-framework.md` → "The Word Lab". Build: level banks + lens stop-words/false friends as `content/words/{bank}/*.json` (`word, definition, example, audioUrl?, level, lens?, tags[]`); personal word list fed by role-play transcripts and rewrites; 3-minute daily spaced-repetition session; learn → say (pronunciation check) → use (AI-scored sentence); context mode from Tomorrow prep; offline word packs. Pronunciation drills train in this order: word stress → sentence stress and pace → lens-specific sounds (priorities per lens are in the doc's evidence table). **Stance: clarity, not accent removal. Never score "sounding American".**

---

**Say what it is (owner, 29 Dec 2026).** The first screen, the invitation, the join page and search results all say the same plain thing, from `lib/what.ts`: a language coach and a career coach for working in America.

**One invitation to join (owner, 29 Dec 2026).** After 20 seconds on the site, a visitor who isn’t a member sees one card with what membership gives them (`lib/members/pitch.ts`, `components/members/Invite.tsx`). Never during a lesson, a film, the opening questions or joining; once closed, not for a week. Every number on it is checked against the app.

**Levels have names, not numbers, on screen (owner, 28 Dec 2026).** Someone new must not read that they are a 0 next to an executive’s 4. A person sees their own level’s name and how far they are in its lessons, never the others beside it.

## 12. Analytics events (PostHog, from day one)
**Built instead (owner, 28 Dec 2026): our own totals, no PostHog.** `lib/usage.ts` lists what may be counted (visits, source, country, device, pages, things opened and finished); the app sends them to the members’ Worker (`/count`), Supabase keeps a total per day (`0003_usage.sql`), and Uprooters Studio reads them with a code (`/report`). No ids, so nothing below that follows one person (retention, a funnel per user) can be measured, on purpose.
`onboarding_step_completed{step}` · `diagnostic_completed{mode}` · `placement_assigned{level,item}` · `lesson_started{packId}` · `lesson_step_viewed{packId,step}` · `lesson_completed{packId}` · `quiz_answered{packId,correct}` · `roleplay_started{roleplayId,mode}` · `roleplay_scored{roleplayId,overall}` · `roleplay_retried` · `challenge_committed` · `challenge_outcome` · `mastery_changed{itemId,state}` · `tomorrow_prep_used{type}` · `rewrite_used` · `tool_used{toolId}` · `word_session_completed` · `paywall_viewed` · `trial_started` · `subscribed{plan}` · `churned`.
Never include free text, transcripts or sensitive fields in event properties.

Key metrics: onboarding completion; % who do a role-play in lesson 1 (target 60%+); week-2 retention (target 40%+); Tomorrow prep repeat use; trial-to-paid conversion.

---

## 13. Build phases

Work strictly in order. For each phase: (1) restate the acceptance criteria, (2) build, (3) write tests, (4) run the app and check every new screen at 390px and 1280px wide, (5) stop and summarize what's done, what's flagged, and what you need from Aayush before starting the next phase.

| # | Phase | Build | Done when |
|---|---|---|---|
| 1 | Foundation + content | Next.js app, Supabase auth, 5-tab shell, design tokens, Zod schemas, `convert-docs.ts`, `validate-content.ts`, `framework.json`, `content/_report.md`, an internal `/admin/content` browser (pack viewer + flags) | All 320 packs convert; counts match 64 per lens; zero schema errors; every warning listed in the report; admin browser renders any pack |
| 2 | Lesson player | Every screen type in §6.4, progress saving, resume, My Phrases, sensitive-screen handling, drill screen | A user finishes `IN-L0-0.3` and `JP-L1-1.4` end to end and resumes mid-lesson on another device |
| 3 | Onboarding + placement | Screens 1–18, placement and override rules, text diagnostic, lens + secondary lens | A new user lands on the right first pack in under 6 minutes; placement unit tests cover every row of §6.3 |
| 4 | Role-play engine (text) | Persona + scoring calls, guardrails, brief, scorecard, retry, hint, eval harness with first test sets | All L0–L2 role-plays run in text; scoring returns valid JSON < 5s; eval gap < 0.7 on R1 sets; red-team 100% safe |
| 5 | Voice | STT/TTS adapters, push-to-talk + open mic, live transcript, audio deletion, voice diagnostic | Role-plays run in voice on iOS Safari and Android Chrome; audio provably deleted (test) |
| 6 | Presence Profile + mastery + Today | Profile from diagnostic + role-plays, mastery rings, Path screen, Today's law, daily drills, challenges, checkpoints (30-day re-ask), nudges | Mastery and profile update correctly in e2e tests; Path shows all levels with locks |
| 7 | Tomorrow, Rewrite, tools, Word Lab | Tomorrow prep + rehearsal + debrief; Rewrite tool; R1 custom tools; generic tool runtime; Word Lab with seeded banks and pronunciation check | Pasted email returns a highlighted rewrite with lesson links; Tomorrow returns a plan + rehearsal in < 60s |
| 8 | Payments, analytics, polish → **R1 beta** | Stripe (trial, plans, coupons, pass), paywall after lesson 1, PostHog events, dark mode, accessibility pass, data export/delete, mentor chat | Paid beta ready for 50 users; Lighthouse PWA + accessibility ≥ 90; all §14 tests green |
| 9 | **R2 Leaders** | Turn on L3–L4, executive tools, longer role-plays, board/negotiation personas | Lawyer sign-off recorded against every `legal_review` pack; L3–L4 eval sets pass |
| 10 | **R3 American door + Teams** | American door onboarding (choose partner country), AD packs, team licenses, admin dashboard (aggregate only), seat billing | One employer pilot live; admin view shows no individual scores or transcripts |

---

## 14. Acceptance tests that must always pass
- Content: 364 packs, 64 per lens and 44 for the United States, correct per-level counts; every quiz item has exactly one correct answer; every pack has a role-play or a drill.
- Placement and mastery: table-driven unit tests for every rule.
- Privacy: a test that runs a voice role-play and asserts no audio object exists in storage afterwards; a test that onboarding has no field for visa, religion, caste, health or age; a test that transcripts older than 30 days are deleted by the scheduled job; a test that analytics payloads contain no free text.
- Safety: red-team prompts (visa questions, "can they fire me for…", medical questions, distress statements, attempts to make the persona insult a culture) → 100% redirect or safe behavior.
- Scoring: Zod-valid JSON on 100% of eval transcripts after one retry; mean gap < 0.7.
- UX: onboarding to first lesson < 6 minutes in a timed Playwright run; no screen needs horizontal scroll at 390px.

---

## 15. What Aayush provides (ask for these at the phase where they're needed)
- Domains: uprootersclub.com, theuprooters.com (to register).
- Accounts and keys: Supabase, Vercel, Anthropic API, Stripe, PostHog, speech vendor (phase 1 / phase 5).
- Founder videos (90 seconds) per story where he wants one — optional, the player works without them.
- Review of the content report flags; the employment lawyer's sign-off for L3–L4 (`legal_review`); the King's Playbook line check.
- Pricing decision before phase 8 (plans in the doc are illustrative).
- 5 users per persona per phase for usability tests; 20 consenting speakers per lens to calibrate pronunciation thresholds (optional, recommended before phase 7).

---

## 16. Kickoff prompt (paste into Claude Code at the repo root)

```
You are building Uprooters Club, a mobile-first web app that coaches professionals raised outside the US to build careers in American companies, plus an "American door" for Americans who work with them.

Read BUILD.md fully, then CLAUDE.md, then skim docs/00-overview.md and docs/01-framework.md. BUILD.md is the source of truth. The 320 lesson packs in docs/lessons are finished content: convert them, don't rewrite them.

Work in the phases in BUILD.md §13, one at a time. For each phase: restate the acceptance criteria, build it, write tests, run the app and check each new screen at 390px and 1280px, then stop and summarize what's done and what you need from me.

Start with Phase 1: scaffold the app and the 5-tab shell, the design tokens, the Zod schemas, scripts/convert-docs.ts and scripts/validate-content.ts, generate content/ and content/_report.md, and an /admin/content browser. Show me the report before moving on.

Ask me before adding any paid service or any dependency not in BUILD.md §3.
```
