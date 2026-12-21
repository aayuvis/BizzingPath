# BizzingPath: app build spec for Claude Code

This spec is meant to go straight into Claude Code with the lesson packs. It covers v1: the expat door, the India lens and Level 0, built so new countries and levels are added as content, not code.

## Scope, stack and app structure

### v1 scope

- **In:** Expat door only. India lens. Level 0, 12 lessons. Onboarding with placement. Lesson player. Voice role-play. Quiz. Daily drill. “Tomorrow” prep. Email rewrite tool. Progress tracking. Paywall after the first lesson.

- **Out of v1:** The American door, other lenses (content-ready but not live), Levels 1 to 4, team licenses, a native app.

- **Built so that:** A new country, level or lesson is a content file, not a code change.

### Recommended stack

| Layer | Choice | Why |
|---|---|---|
| App | Next.js (React, TypeScript), mobile-first, installable as a web app (PWA) | One codebase for phone and desktop. Native wrapper later. |
| Styling | Tailwind CSS with a small component library | Fast to build, consistent |
| Auth, database, storage | Supabase (Postgres) | Auth, row-level security, file storage in one place |
| AI | Claude API | Role-play personas, scoring, rewrites, mentor chat |
| Speech to text | A streaming speech-to-text service, chosen in phase 1 | Voice role-play |
| Pronunciation scoring | A speech service with pronunciation assessment | Lesson 0.11 |
| Text to speech | A natural voice service with several American voices | Personas speak out loud |
| Payments | Stripe | Subscriptions, trials, coupons for alumni groups |
| Analytics | PostHog or similar | Funnels, retention, lesson completion |
| Content | Lesson packs as JSON files in the repo, validated by a schema | Version-controlled, easy to add lenses |

### App structure

The bottom navigation has five tabs:

1.  **Today:** the daily plan: one drill, one lesson card, one challenge check-in. The default home.

2.  **Path:** the 5-level map. Your current level, lessons completed, locked levels shown as a preview.

3.  **Practice:** all role-plays, the email rewrite tool, and the Word Lab (level-specific vocabulary and lens-specific pronunciation; see the Framework tab).

4.  **Tomorrow:** “I have something big tomorrow.” Prep for a real meeting, email or conversation.

5.  **Me:** profile, country lens, Presence Profile, progress, settings, subscription.

## Onboarding flow

The aim: in under 6 minutes, the user feels understood, sees their personal gaps, and starts the right lesson. No account is needed until after the diagnostic, so they get value before they sign up.

| \# | Screen | Copy (headline / sub) | Input | Logic |
|---|---|---|---|---|
| 1 | Welcome | “You’re great at your job. Let’s make sure America sees it.” / “Built by a President who moved from India to Germany to the US.” | Start | Founder photo and a 15-second video option |
| 2 | Choose your door | “What brings you here?” | I’m building my career in America / I work with people from another country | v1: the second option shows “Coming soon, join the waitlist” |
| 3 | Origin | “Where did you grow up and start your career?” | Country picker: India, China, Germany, Japan, South Korea, Other | Sets the lens. “Other” uses the general lens and asks for their country. |
| 4 | Time in the US | “How long have you worked in the US?” | Not yet / under 6 months / 6 to 24 months / 2 to 5 years / 5+ years | Feeds placement |
| 5 | Role | “What’s your role today?” | Individual contributor / Manager / Director / VP / C-level or President | Feeds placement |
| 6 | Industry | “Where do you work?” | Tech / Finance / Consulting / Healthcare and pharma / Manufacturing / Academia / Other | Picks examples and dress content |
| 7 | Goals | “What do you want most right now?” (pick up to 3) | Understand US work culture / Speak up in meetings / Sound clearer / Get promoted / Lead my team / Negotiate pay / Handle the board | Weights the path |
| 8 | The honest one | “What feedback have you heard that you didn’t know how to act on?” | Chips: “more presence”, “more ownership”, “communicate more”, “be more concise”, “speak up more”, “too direct”, none, or free text | Feeds the diagnostic and the first lesson |
| 9 | Diagnostic intro | “3 quick questions, out loud. 3 minutes. Nobody hears this but you.” | Allow microphone. Text fallback available. | Privacy note: “Audio is deleted after scoring.” |
| 10 | Diagnostic prompt 1 | “Your manager asks: ‘How’s the project going?’ Answer in 30 seconds.” | Voice | Scores bottom line first, ownership, hedging |
| 11 | Diagnostic prompt 2 | “Your manager adds a task you can’t fit. Respond.” | Voice | Scores clean no and options |
| 12 | Diagnostic prompt 3 | “Introduce yourself to a new VP in 20 seconds.” | Voice | Scores brevity, first-name tone, clarity, pronunciation |
| 13 | Presence Profile | “Here’s how Americans are likely hearing you.” | Shows 3 strengths and 3 gaps with one-line explanations | The “that’s me” moment. Shareable card (no audio). |
| 14 | Your starting point | “We’ll start you at Level 0, lesson 3: Yes, no and maybe.” | Accept, or pick another start | Placement result |
| 15 | Daily commitment | “How much time a day?” | 5 / 10 / 15 minutes | Sets the plan size |
| 16 | Reminder | “When should we nudge you?” | Time picker | Push or email |
| 17 | Create account | “Save your profile and progress.” | Email, Google or Apple | Account created here |
| 18 | First lesson | Starts the placed lesson | | Paywall shows only after the first lesson is completed |

### Placement rules

| Time in US | Role | Starting level |
|---|---|---|
| Not yet, or under 6 months | Any | Level 0, lesson 0.1 |
| 6 to 24 months | Individual contributor | Level 0, at the weakest diagnostic gap |
| 6 to 24 months | Manager or above | Level 1, with Level 0 refreshers unlocked |
| 2+ years | Individual contributor | Level 1 or 2, based on goals |
| 2+ years | Manager or director | Level 3 |
| Any | VP, C-level, President | Level 4, with Level 3 unlocked |

Overrides: if the diagnostic shows 2 or more severe Level 0 gaps (for example “I’ll try” plus no answer first), recommend Level 0 refreshers whatever the role. Always let the user pick their start.

### Paywall

- Shown after the first lesson, never before value.

- Copy: “You just did what most people take a year to learn. Keep going.”

- Plans (illustrative, to test): monthly, annual at about 40% off, and a one-off “Big meeting pass”.

- 7-day free trial on annual. Alumni-group coupon codes supported.

## Core loops and screen specs

### Daily loop (Today tab)

1.  **Morning card:** one stop-word swap, or one decoder line, depending on the current lesson.

2.  **Drill:** 2 minutes, from the current lesson’s daily drills.

3.  **Continue lesson:** resumes at the last card.

4.  **Challenge check-in:** “Did you send the Friday update?” Yes / not yet / skip. Logs the outcome.

5.  **Streak:** days active this week, shown softly. Streak loss is never shown as a failure.

### Lesson player

Each section of a lesson pack becomes one or more screens:

| Pack section | Screen type | Interaction |
|---|---|---|
| Hook | Quote card | Yes / not yet / unsure response |
| Lesson cards | Swipeable cards, one idea each | Tap to expand the “what to do” line. Audio narration optional. |
| Back home vs here | Two-column compare | Toggle row by row: “back home” / “here” |
| Phrase bank | List with play button | Tap to hear, star to save to My Phrases |
| Before and after | Flip card | Tap to reveal the “after” and the “why” |
| Story | Long-read card | Optional founder video if recorded |
| Quiz | One question per screen | Instant feedback with the “why” |
| Role-play | Launches the role-play screen | See below |
| Daily drills | Added to Today for the next 5 days | Automatic |
| Challenge | Commit button | Adds the check-in |
| Checkpoint | 1 to 5 slider | Stored and re-asked in 30 days |

Progress bar at the top. Exit at any time and resume exactly there.

### Role-play screen

1.  **Brief:** the scenario, who you’re talking to (name, role, a line about their style), and your goal as 2 or 3 checkboxes.

2.  **Live:** voice by default. The persona speaks with text-to-speech and a live transcript shows. Push to talk or open mic. A text mode is available.

3.  **Hint button:** one hint per role-play, such as “Try the priority question.”

4.  **End:** the user ends it, or it ends after 4 minutes or when the goal is met.

5.  **Scorecard:** 4 dimensions scored 1 to 5 with one line each. Best moment quoted. One thing to change, with a rewrite of the user’s own sentence.

6.  **Retry:** “Try it again with the fix.” Show the score change on retry.

7.  **Save:** the best lines go to My Phrases.

### Tomorrow prep

- **Input:** What is it (meeting, presentation, 1:1, negotiation, interview, email)? Who’s in it (role, style, what they care about)? Your goal in one line. Optional: upload a deck or paste notes.

- **Output in 60 seconds:**

  1.  A 3-line game plan: your opening line, your key message, your ask.

  2.  5 phrases for this situation, from the phrase banks plus generated ones.

  3.  Watch-outs from the user’s Presence Profile: “You tend to hedge. Lead with the number.”

  4.  A rehearsal role-play with a persona built from the description.

- **Next day:** “How did it go?” Three-tap debrief, plus an optional note for decoding what happened.

### Email and Slack rewrite tool

- Paste text, choose the recipient (manager, peer, senior leader, client) and the goal.

- Output: the American version, with changes highlighted, each with a one-line reason linked to the lesson that teaches it.

- Counts stop phrases and logs them to the user’s progress (lesson 0.4).

- Privacy: the text is processed and not stored unless the user saves it.

### Path tab

- The 5 levels as a vertical journey. Each level shows its lessons as nodes: done, current or locked.

- Locked levels show their lesson titles to create pull.

- Each node opens a lesson summary: the time it takes, the goal, the last score.

### Me tab

- **Presence Profile:** current strengths and gaps, updated from role-play scores over time.

- **Lens:** origin country, with a switch for people with two backgrounds (for example, born in India and worked in Germany).

- **Progress:** lessons, role-play score trends per dimension, stop phrases per email.

- **My Phrases:** saved lines, playable.

- **Settings:** reminders, voice on or off, data and privacy, subscription.

## UI and design considerations

### Feel

- **Premium executive, not language school.** Think private-bank app or a good business publication. Users are high earners who don’t want to feel like students.

- **Respectful, never condescending.** Every “back home” habit is framed as a strength in its own context. Never use “wrong”. Use “how it’s read here”.

- **Calm confidence.** Plenty of white space, one idea per screen, no clutter, no cartoon mascots.

### Visual system

- **Type:** One serif for headlines (authority) and one clean sans-serif for body text. Body 17px minimum on mobile.

- **Color:** A deep navy or ink base, warm off-white background, one accent color for actions. Each country lens gets a subtle accent tint on lens-specific cards, never flags.

- **Imagery:** Real-looking professionals of many backgrounds in real US office settings. No stereotyped costumes, gestures or settings.

- **Icons:** Line icons, consistent stroke weight.

- **Dark mode:** Supported from v1.

### Interaction

- **Mobile-first, one-thumb use.** Primary actions in the bottom third of the screen.

- **Voice-first role-play,** with text always available for people in open offices.

- **Short sessions:** every unit finishes in 2 to 5 minutes and can be resumed.

- **Instant feedback:** quiz answers and rewrite suggestions appear in under a second. Role-play scoring in under 5 seconds.

- **Gentle gamification:** progress, levels and weekly activity. No leaderboards, because comparison hurts this audience.

### Sensitive content

- Hygiene, dress and personal-presence lessons carry a short intro: “Things nobody tells you, said privately.” No social sharing on those screens.

- The outfit photo check never stores the image. Show that on screen.

- Never ask about visa status, religion, caste or family plans. Onboarding asks only about time in the US and role.

- No legal or immigration advice. Where it comes up (pay negotiation, name forms), show “Talk to an immigration attorney” with no further detail.

### Accessibility and reach

- WCAG AA contrast. Captions on all audio and video. Adjustable speech speed for personas.

- Works on slow connections: lessons load as text first, audio second.

- Time-zone aware reminders. Many users work with India-hours teams.

## Content schema, role-play engine, data model, privacy

### Lesson pack schema

Each lesson pack in the doc becomes one JSON file at content/{lens}/{level}/{lessonId}.json. Claude Code should write a schema validator and a converter from the doc’s structure.

{  
"id": "IN-L0-03",  
"lens": "IN",  
"level": 0,  
"order": 3,  
"title": "Yes, no and maybe",  
"minutes": 14,  
"goal": "Give clean yes, no and not-yet answers, and decode what Americans mean",  
"triggers": \["workload requests", "deadlines"\],  
"unlocks": \["IN-L0-04"\],  
"hook": { "quote": "...", "attribution": "Priya, 32 (composite)" },  
"cards": \[ { "title": "Americans take words literally", "body": "...", "action": "...", "table": null } \],  
"compare": \[ { "situation": "...", "backHome": "...", "readAs": "...", "doHere": "..." } \],  
"phrases": \[ { "text": "Yes, by Thursday 3pm.", "tag": "commit" } \],  
"beforeAfter": \[ { "before": "...", "after": "...", "why": "..." } \],  
"story": { "title": "...", "body": "...", "lesson": "...", "composite": true, "founderVideoId": null },  
"quiz": \[ { "q": "...", "options": \["..."\], "correct": 1, "why": "..." } \],  
"roleplay": { "id": "RP-IN-L0-03" },  
"drills": \["..."\],  
"challenge": { "text": "...", "checkInAfterDays": 7, "outcomes": \["done", "not yet", "skip"\] },  
"checkpoint": { "statement": "When I say yes, people can count on it.", "recheckDays": 30 }  
}

Role-plays live in their own files so they can be reused across lenses:

{  
"id": "RP-IN-L0-03",  
"scenario": "Manager adds a client demo to Friday; you are full.",  
"persona": {  
"name": "Dan Reilly", "role": "Engineering manager", "age": 41,  
"style": "friendly, under pressure from his VP",  
"hiddenGoal": "wants a reliable answer; respects pushback with options",  
"voice": "american_male_mid"  
},  
"userGoals": \["avoid a soft yes", "offer two options", "ask Dan to choose"\],  
"openingLine": "Hey, any chance you can put together the client demo for Friday too?",  
"branches": \[  
{ "if": "soft yes", "then": "accept warmly, then jump to Friday: 'So is the demo ready?'" },  
{ "if": "flat no", "then": "push once: 'It's really important.'" },  
{ "if": "options offered", "then": "choose one and thank the user" }  
\],  
"maxMinutes": 4,  
"rubric": \[  
{ "dimension": "Clarity", "anchors": { "1": "soft yes", "3": "clear, no options", "5": "clear with 2 options" } },  
{ "dimension": "Prioritization", "anchors": { "1": "accepted everything", "3": "mentioned load", "5": "asked Dan to choose" } },  
{ "dimension": "Warmth", "anchors": { "1": "defensive", "3": "neutral", "5": "happy to help, here's how" } },  
{ "dimension": "Commitment", "anchors": { "1": "no date", "3": "one date", "5": "a date per option" } }  
\],  
"hint": "Try: 'Happy to. Which of my two deliverables should move?'"  
}

### Role-play engine

Two Claude calls per role-play:

1.  **Persona call (each turn):** the system prompt holds the persona, the scenario, the branches and the rules. Rules include: stay in character; reply in 1 to 3 short spoken sentences; never coach during the scene; follow the branch that matches the user’s behavior; end the scene when the goal is met or at the time limit.

2.  **Scoring call (at the end):** input is the transcript, the rubric, the user’s lens and their Presence Profile. Output is strict JSON: a score per dimension, a one-line reason each, the best user line quoted, one sentence to change with a rewrite, and the linked lesson ID.

Guardrails for both calls:

- No legal, immigration, tax or medical advice. Point to a professional.

- No judgment of the user’s culture. Explain how a behavior is read in the US.

- No storing of sensitive details the user mentions (health, religion, status).

- If the user seems distressed, step out of the role-play and point them to support.

The same engine powers Tomorrow prep (with a persona generated from the user’s description) and the onboarding diagnostic (with three fixed prompts and a diagnostic rubric).

### Data model (core tables)

| Table | Key fields |
|---|---|
| users | id, email, name, created_at, plan, timezone |
| profiles | user_id, door, lens, secondary_lens, years_in_us_band, role_level, industry, goals\[\], feedback_heard\[\], daily_minutes, reminder_time |
| presence_profile | user_id, dimension, score, updated_at, source (diagnostic, role-play) |
| lesson_progress | user_id, lesson_id, status, last_card, completed_at, quiz_score |
| roleplay_sessions | id, user_id, roleplay_id, started_at, scores_json, best_line, change_line, retry_of |
| challenges | user_id, lesson_id, committed_at, outcome, outcome_at |
| checkpoints | user_id, lesson_id, rating, asked_at |
| phrases_saved | user_id, phrase_text, source_lesson_id |
| rewrites | user_id, created_at, stop_phrase_count (the text itself is not stored unless saved) |
| subscriptions | user_id, stripe_customer_id, status, plan, renews_at |

### Privacy rules

- Delete audio after transcription and scoring. Keep transcripts for 30 days for the user’s own review, then delete them unless saved.

- Never store outfit photos.

- Never collect visa or immigration status, religion, caste or health.

- Users can export and delete everything from Settings.

- Company licenses (later) see only aggregate completion data, never transcripts or scores per person.

## Build phases and the Claude Code kickoff prompt

### Phases

| Phase | What gets built | Done when |
|---|---|---|
| 1\. Foundation (week 1) | Next.js app, Supabase auth, the 5-tab shell, design tokens, the content schema and validator, the 4 India lesson packs converted to JSON | The app runs on a phone, and all 4 lessons pass validation |
| 2\. Lesson player (week 2) | Every screen type in the lesson player, progress saving, resume | A user can finish lesson 0.3 end to end and resume mid-lesson |
| 3\. Onboarding and placement (week 3) | Screens 1 to 18, placement rules, the text version of the diagnostic | A new user lands on the right first lesson in under 6 minutes |
| 4\. Role-play engine (weeks 4 and 5) | Text role-play first, then voice (speech-to-text and text-to-speech), the scoring call, the scorecard, retry | The 4 role-plays run in voice, and scoring returns valid JSON in under 5 seconds |
| 5\. Voice diagnostic and Presence Profile (week 6) | 3 voice prompts, the diagnostic rubric, the profile screen and share card | The profile is generated from real audio and updates after role-plays |
| 6\. Tomorrow prep and rewrite tool (week 7) | Both tools, sharing the role-play engine | A pasted email returns a highlighted rewrite. Tomorrow prep returns a plan and a rehearsal. |
| 7\. Payments, analytics, polish (week 8) | Stripe, paywall after lesson 1, analytics events, dark mode, accessibility pass | Paid beta ready for 50 users |

### Analytics events to track from day 1

onboarding_step_completed · diagnostic_completed · lesson_started · lesson_completed · quiz_answered · roleplay_started · roleplay_scored · roleplay_retried · challenge_committed · challenge_outcome · tomorrow_prep_used · rewrite_used · paywall_viewed · trial_started · subscribed · churned

**Key metrics:** onboarding completion, rate of a role-play within the first lesson, week-2 retention, Tomorrow prep repeat use, conversion from trial to paid.

### Kickoff prompt for Claude Code

Paste this into Claude Code with this doc exported as markdown into /docs:

You are building BizzingPath, a mobile-first web app that coaches professionals raised outside the US to build careers in American companies.  
  
Read /docs fully before writing code. The App build spec is the source of truth for scope, screens, schema and phases. The India Level 0 lesson packs are the content.  
  
Stack: Next.js (App Router, TypeScript), Tailwind, Supabase (auth, Postgres, storage), Claude API for role-play and scoring, Stripe. PWA installable.  
  
Work in the phases in the spec. For each phase:  
1. Restate the acceptance criteria.  
2. Build it.  
3. Write tests for the logic (placement rules, schema validation, scoring JSON parsing).  
4. Run the app and check each screen on a 390px-wide viewport.  
5. Stop and summarize what's done before starting the next phase.  
  
Phase 1 first: scaffold the app, the 5-tab shell, the design tokens from the UI section, the JSON schema for lesson packs and role-plays, a validator, and convert the 4 India lesson packs in /docs into content/IN/0/\*.json and content/roleplays/\*.json.  
  
Rules:  
- Content is data. No lesson text in components.  
- Follow the privacy rules in the spec exactly: delete audio after scoring, never store photos, never collect visa status.  
- No legal or immigration advice in any generated text.  
- Ask me before adding any paid third-party service.

### What Aayush needs to provide

- [ ] Domain for BizzingPath: register bizzingpath.com, bizzingpath.app and bizingpath.com

- [ ] Accounts: Supabase, Stripe, Anthropic API, a speech vendor

- [ ] Founder videos for the 4 lessons (90 seconds each)

- [ ] Review of the 4 India lesson packs before conversion
