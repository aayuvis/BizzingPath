/**
 * "Swipe": a feed that ends. Rounds of twelve, at most four a day (owner, 22 Dec 2026).
 * Each round: something to watch first, then mostly work moments (lib/moves.ts) for the day's lesson, the
 * person's level and their lowest skills, and one line to use today (the owner, 26 Dec 2026: "married to the level or the need").
 * Pure: it SELECTS from the lessons, the films, the accent bank, the notes and the US pages,
 * and never writes a line of its own. A card comes back only when its kind has run out, or
 * when it was missed (three days later).
 */
import type { LessonPack } from "./content/schemas";
import { SPEAK, wrongFor } from "./speak";
import { BANK, type Word } from "./accent/data";
import { choices, CULTURE, mix, USE } from "./culture";
import { axisOf, lessonItem } from "./skills";
import { AXES } from "./onboarding/config";
import { beatsOf, cap, comebackOf, poolFor, type Comeback } from "./daily";
import { NOTES } from "./founders";
import { WORK_MOVES } from "./moves";
import { BASICS, REGIONS } from "./usa";
import { INDUSTRIES, MOMENTS, MORE_CITIES, YEAR } from "./usa-work";

export const ROUND = 12;
export const ROUNDS = 4;
export const BACK_AFTER = 3; // days until a missed card returns

export interface FeedFilm { id: string; title: string; line: string; poster: string; dur: number; clip: boolean; ask: { q: string; ans: number; opts: [string, string][] } | null }
/** A cartoon (public/watch/toons.json): dealt as a clip, with its own question after it. */
export interface ToonInfo { id: string; title: string; line: string; poster: string; dur: number; /** one of the six: what the skill is and three ways to raise it */ skill?: string; /** a real life, from public records (tools/uproot), and not a joke */ real?: true; ask: NonNullable<FeedFilm["ask"]> }
export interface Option { text: string; note?: string }
interface Base { id: string }
export type Card =
  | (Base & { kind: "pair"; packId: string; topic: string; text: string; lands: boolean; better: string; note: string | null })
  | (Base & { kind: "quiz" | "ask" | "saying"; tag: string; q: string; photo?: string; hint?: string; full?: string; options: Option[]; ans: number; why?: string; packId?: string; topic?: string })
  | (Base & { kind: "flip"; tag: string; front: string; photo: string; big: string; body: string; hear?: string; by?: "they" })
  | (Base & { kind: "push"; tag: string; say: string; right: boolean; labels?: [string, string]; photo?: string; head?: string; big: string; body: string; hear: string })
  | (Base & { kind: "word"; word: Word })
  | (Base & { kind: "ear"; pair: [string, string]; said: 0 | 1 })
  | (Base & { kind: "echo" | "line"; packId: string; text: string })
  | (Base & { kind: "talk"; c: Comeback })
  | (Base & { kind: "region"; ask: string; line: string; region: string; choices: string[]; keep: string })
  | (Base & { kind: "clip" | "film"; film: FeedFilm })
  | (Base & { kind: "city"; name: string; region: string; x: number; y: number; line: string })
  | (Base & { kind: "fact"; tag: string; title: string; body: string; doThis: string; tab: string })
  | (Base & { kind: "story"; packId: string; title: string; beats: string[]; lesson: string; real?: true })
  | (Base & { kind: "note"; title: string; quote: string; tryThis: string; art?: string; noteId: string; item?: string; to?: { to: string; label: string } });

/** What a slot can ask for. A slot draws from one pool; some pools mix kinds. */
export type Pool = "founder" | "move" | "pair" | "quiz" | "word" | "ear" | "echo" | "act" | "ask" | "saying" | "clip" | "film" | "us" | "tale" | "line" | "office" | "ref" | "sport" | "chat" | "flip" | "push" | "finish" | "avoid" | "better" | "fast";
export type Pools = Record<Pool, Card[]>;

/** One founder’s story a day, told once each: when a person has had them all, that place goes to a word. */
const INSTEAD: Partial<Record<Pool, Pool>> = { founder: "word" };
/** The first round carries seven or more lesson questions: they are what the six skill numbers are made of (lib/skills.ts). */
const FIRST: Pool[] = ["clip", "ask", "move", "pair", "move", "founder", "move", "quiz", "move", "act", "move", "line"];
const LATER: Pool[] = ["film", "move", "pair", "move", "word", "move", "quiz", "us", "move", "act", "tale", "line"];
/** "Get the reference" on its own: the same screen, only these cards, as many rounds as they like. */
export const REF: Pool[] = ["ref", "avoid", "office", "sport", "flip", "push", "finish", "chat", "avoid", "ref", "sport", "flip"];
/** The rounds of the other tabs: the same screen and twelve cards, about one thing. */
export const DECKS = {
  speak: { key: "bp_speak", out: "/americanisms", plan: ["better", "word", "fast", "office", "ear", "avoid", "chat", "word", "sport", "push", "better", "ref"] },
  watch: { key: "bp_clips", out: "/watch", plan: ["clip", "ask", "clip", "ask", "clip", "ask", "clip", "ask", "clip", "ask", "clip", "ask"] },
  coach: { key: "bp_replies", out: "/coach/rehearsals", plan: ["act", "pair", "echo", "quiz", "act", "pair", "line", "quiz", "pair", "echo", "act", "quiz"] },
} as const satisfies Record<string, { key: string; out: string; plan: readonly Pool[] }>;
export type DeckId = keyof typeof DECKS;
export const DOING: Pool[] = ["flip", "push", "pair", "word", "ask", "quiz", "ear", "echo", "act", "saying"];

const OFF = /\b(visas?|sponsorship|immigration|trade war|politic\w*|religio\w*)\b/i;
/** A question makes sense alone when it puts "you" in a moment, or asks plainly when, how or what's best, and doesn't lean on its lesson. */
const alone = (q: string) => q.length >= 22 && (/\b(you|your|you’re|you’ll)\b/i.test(q) || (/^(Best |When |How |A good |A strong |At a US )/.test(q) && !/\bit\b/.test(q)));
const LEANS = /\brules?\b|which (is|of)|lesson|stor(y|ies)|framework|\bgap\b|\blaws?\b|401|\bmatch\b|\bPIP\b|insur|\bHR\b|legal|pregnan|\btax|stock|equity|health|this level|complaint|India-only/i;

/** A line someone could say or write, not the tail of a sentence begun in the lesson. */
const whole = (t: string) => /^[“"(*]*[A-Z0-9$]/.test(t) && t.length >= 12;

/** The docs set actions in brackets or lower case; on a card of their own they start like a line. */
const tidy = (t: string) => cap(t.replace(/^\(([^()]*)\)$/, "$1"));
const PRIVATE = /\b(visa|immigration|attorney|PIP|warning|HR|resigns?|political|politics|spies)\b/i;

const hash = (s: string) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
/** A fixed shuffle: every id has its own place in the order, so new content never moves the old. */
const mixed = <T extends { id: string }>(xs: T[]) => [...xs].sort((a, b) => hash(a.id) - hash(b.id) || a.id.localeCompare(b.id));
const turn = <T,>(xs: T[], by: number) => xs.map((_, i) => xs[(i + by) % xs.length]);

const wordCards = () => mixed(BANK.words.map((word): Card => ({ id: `word:${word.word}`, kind: "word", word })));
const earCards = () => mixed(BANK.sounds.flatMap((s) => s.pairs).map((p): Card => ({ id: `ear:${p[0]}/${p[1]}`, kind: "ear", pair: [p[0], p[1]], said: (hash(p.join()) % 2) as 0 | 1 })));
/** What a deck draws from. Speak is the same for everybody; Watch needs only the films; Coach, the lessons, and only what somebody says to you. */
export function deckPools(id: DeckId, path: LessonPack[], films: FeedFilm[]): Pools {
  if (id === "speak") return { ...refPools(), word: wordCards(), ear: earCards() };
  const all = poolsOf(path, films);
  return id === "coach" ? { ...all, act: all.act.filter((c) => c.kind === "talk") } : all;
}

/** Every card this person could be dealt. `path`: the lessons at their height (poolFor). */
export function poolsOf(path: LessonPack[], films: FeedFilm[]): Pools {
  const packs = path.filter((p) => !p.privateScreens && !p.flags.some((f) => f.kind === "legal_review" && /whole item/.test(f.reason)));
  // Something said, or something done. Shown alone, a short scrap ("no posts.") says neither.
  const pair = packs.flatMap((p) => p.beforeAfter.flatMap((b, i): (Card & { kind: "pair" })[] => {
    const id = `pair:${p.id}:${i}`, before = tidy(b.before), after = tidy(b.after);
    if (OFF.test(`${before} ${after}`) || PRIVATE.test(`${before} ${after}`)) return [];
    const can = { after: after.length >= (whole(b.after) ? 12 : 30), before: before.length >= (whole(b.before) ? 12 : 18) };
    if (!can.after && !can.before) return [];
    const lands = can.after && (!can.before || hash(`${id}!`) % 2 === 0);
    return [{ id, kind: "pair", packId: p.id, topic: p.title, text: lands ? after : before, lands, better: after, note: b.note }];
  }));
  const quiz = packs.flatMap((p) => p.quiz.flatMap((q): Card[] => {
    if (q.kind !== "mcq") return [];
    const all = `${q.question} ${q.options.join(" ")}`;
    if (!alone(q.question) || LEANS.test(all) || OFF.test(all)) return [];
    // the lessons nearly always put the right answer second: turn the list so no place is a habit
    const by = hash(q.id) % q.options.length;
    return [{ id: `quiz:${q.id}`, kind: "quiz", tag: p.title, q: q.question, options: turn(q.options, by).map((text) => ({ text: cap(text) })), ans: (q.answerIndex - by + q.options.length) % q.options.length, why: q.why ?? undefined, packId: p.id, topic: p.title }];
  }));
  const move = path.flatMap((p) => WORK_MOVES.filter((m) => m.item === p.itemId).map((m): Card => {
    const id = `move:${m.id}`, photo = `scene-${m.item}`;
    if (m.kind === "say") return { id, kind: "push", tag: p.title, photo, say: m.q, right: m.ok, big: m.better, body: m.why, hear: m.better };
    const { options, ans } = mix(id, m.right, m.wrong);
    const link = p.privateScreens ? {} : { packId: p.id, topic: p.title };
    return { id, kind: "quiz", tag: p.title, photo, q: m.q, ...(m.kind === "mean" ? { hint: "What do they mean?" } : {}), options: options.map((text) => ({ text })), ans, why: m.why, ...link };
  }));
  const said = packs.flatMap((p) => p.phrases.map((x, i) => ({ packId: p.id, i, text: x.text }))).filter((x) => !OFF.test(x.text) && !/eye-yoosh/.test(x.text) && whole(x.text) && x.text.length >= 14 && x.text.length <= 110 && !/[_[…]|\.\.\./.test(x.text));
  const talk = packs.flatMap((p): Card[] => { const c = comebackOf(p); return c ? [{ id: `talk:${p.id}`, kind: "talk", c }] : []; });
  const region = MOMENTS.flatMap((m) => m.lines.map(([r, line]): Card => ({ id: `region:${m.id}:${r}`, kind: "region", ask: m.ask, line, region: r, choices: m.lines.map(([x]) => x), keep: m.keep })));
  const saying = REGIONS.map((r, i): Card => {
    const wrong = [REGIONS[(i + 4) % REGIONS.length], REGIONS[(i + 7) % REGIONS.length]];
    const by = hash(`saying:${r.id}`) % 3;
    return { id: `saying:${r.id}`, kind: "saying", tag: `You hear this in: ${r.name}`, q: r.hear.line, options: turn([r, ...wrong], by).map((x) => ({ text: x.hear.means })), ans: (3 - by) % 3 };
  });
  // what not to ask at work stays in its own deck when it names a subject the daily cards leave alone
  const { office, ref, sport, chat, flip, push, finish, avoid, better, fast } = Object.fromEntries(Object.entries(refPools()).map(([k, v]) => [k, v.filter((c) => !OFF.test(JSON.stringify(c)))])) as Pools;
  // Someone who grew up here doesn't need the pronunciation cards: two more kinds of office talk instead
  const grewUpHere = path[0]?.lens === "US";
  return {
    founder: NOTES.filter((n) => !(grewUpHere && n.href?.to === "/accent")).map((n): Card => {
      const p = path.find((x) => x.itemId === n.item && !x.privateScreens);
      return { id: `note:${n.id}`, kind: "note", title: n.title, quote: n.short, tryThis: n.tryThis, art: n.photo, noteId: n.id, item: n.item, to: p ? { to: `/lesson/${p.id}`, label: `Lesson: ${p.title}` } : n.href?.to === "/daily" ? undefined : n.href };
    }),
    move: mixed(move),
    pair: mixed(pair as Card[]),
    quiz: mixed(quiz),
    word: grewUpHere ? mixed([...office, ...push]) : wordCards(),
    ear: grewUpHere ? mixed([...chat, ...finish]) : earCards(),
    echo: mixed(said.filter((x) => x.i % 2 === 0).map((x): Card => ({ id: `echo:${x.packId}:${x.i}`, kind: "echo", packId: x.packId, text: x.text }))),
    line: mixed(said.filter((x) => x.i % 2 === 1).map((x): Card => ({ id: `line:${x.packId}:${x.i}`, kind: "line", packId: x.packId, text: x.text }))),
    act: mixed([...talk, ...region]),
    office, ref, sport, chat, flip, push, finish, avoid, better, fast,
    saying: mixed([...saying, ...office, ...ref, ...sport, ...chat, ...flip, ...push, ...finish, ...avoid, ...(grewUpHere ? [] : [...better, ...fast])]),
    clip: films.filter((f) => f.clip && f.ask).map((film): Card => ({ id: `clip:${film.id}`, kind: "clip", film })),
    ask: films.filter((f) => f.clip && f.ask).map((f): Card => ({ id: `ask:${f.id}`, kind: "ask", tag: f.title, q: f.ask!.q, options: f.ask!.opts.map(([text, note]) => ({ text, note })), ans: f.ask!.ans })),
    film: mixed(films.filter((f) => !f.clip).map((film): Card => ({ id: `film:${film.id}`, kind: "film", film }))),
    us: mixed([
      ...REGIONS.flatMap((r) => [...r.cities, ...MORE_CITIES[r.id]].map(([name, x, y, line]): Card => ({ id: `city:${name}`, kind: "city", name, region: r.id, x, y, line }))),
      ...BASICS.map((b): Card => ({ id: `fact:${b.title}`, kind: "fact", tag: b.group, title: b.title, body: b.body, doThis: b.doThis, tab: "business" })),
      ...YEAR.map((m): Card => ({ id: `fact:${m.month}`, kind: "fact", tag: "The work year", title: `${m.month}: ${m.mood}`, body: m.what, doThis: m.doThis, tab: "year" })),
      ...CULTURE.sports.map((p): Card => ({ id: `fact:sport-${p.id}`, kind: "fact", tag: `${p.name}: ${p.when}`, title: p.name, body: p.big, doThis: `Ask: “${p.ask}”`, tab: "sports" })),
      ...INDUSTRIES.map((n): Card => ({ id: `fact:${n.name}`, kind: "fact", tag: n.where, title: n.name, body: n.counts, doThis: n.watch, tab: "industries" })),
    ]),
    tale: mixed(packs.filter((p) => !OFF.test(p.story.body.join(" "))).map((p): Card => ({ id: `story:${p.id}`, kind: "story", packId: p.id, title: p.story.title, beats: beatsOf(p.story.body), lesson: cap(p.story.lesson ?? ""), ...(p.story.composite ? {} : { real: true as const }) }))),
  };
}

const ENOUGH = 10;
/** The cards at someone's height. A skill with few questions there borrows from the other levels, or it could never be measured. */
export function poolsAt(path: LessonPack[], height: number, films: FeedFilm[]): Pools {
  const mine = poolsOf(poolFor(path, height), films), all = poolsOf(path, films);
  const ax = (c: Card) => axisOf(lessonItem(c.id));
  mine.founder = all.founder; // a story belongs to no level, and its lesson may be on another one
  const thin = AXES.map((a) => a.id).filter((a) => [...mine.pair, ...mine.quiz].filter((c) => ax(c) === a).length < ENOUGH);
  if (!thin.length) return mine;
  const add = (k: "pair" | "quiz") => [...mine[k], ...all[k].filter((c) => thin.includes(ax(c)!) && !mine[k].some((m) => m.id === c.id))];
  return { ...mine, pair: add("pair"), quiz: add("quiz") };
}

const ROOMS = ["0.3", "0.4", "0.6", "0.8", "1.1", "1.4", "1.5", "1.6", "2.1", "2.2", "2.6", "3.1", "3.2", "3.4", "3.6", "3.7", "4.6"];
/** The cards of "Get the reference". They stand on their own, so nothing about the person is needed. */
export function refPools(): Pools {
  const room = (id: string) => (hash(id) % 6 ? `scene-${ROOMS[hash(id) % ROOMS.length]}` : "sayings"); // office talk happens in many rooms
  const office = CULTURE.sayings.map((s): Card => {
    const { options, ans } = choices(s);
    const more = s.swap ? `${USE[s.use]}. ${s.why} Better: “${s.swap}”` : `${USE[s.use]}. “${s.line}”`;
    return { id: `office:${s.id}`, kind: "saying", tag: "You hear this at work", photo: room(s.id), q: `“${s.say}”`, options: options.map((text, i) => (i === ans ? { text, note: more } : { text })), ans };
  });
  const chat = CULTURE.talk.map((x): Card => {
    const by = hash(`chat:${x.id}`) % 2;
    return { id: `chat:${x.id}`, kind: "ask", tag: x.where, photo: "talk", q: `“${x.they}”`, options: turn([{ text: `${x.you} ${x.ask}`, note: x.why }, { text: x.flop }], by), ans: by ? 1 : 0 };
  });
  const ask = (id: string, x: { tag: string; photo: string; q: string; hint?: string; full?: string }, right: string, wrong: readonly string[], note: string): Card => {
    const { options, ans } = mix(id, right, wrong);
    return { id, kind: "ask", ...x, options: options.map((text, i) => (i === ans ? { text, note } : { text })), ans };
  };
  const ref = CULTURE.pop.flatMap((g) => g.items.map((x) => ask(`ref:${x.id}`, { tag: g.name, photo: g.photo, q: x.ref, hint: "What do they mean?" }, x.short, x.wrong, `${x.src}. ${x.means}`)));
  const nameOf = (id: string) => CULTURE.sports.find((p) => p.id === id)!.name;
  const sport = [
    ...CULTURE.quiz.map((x) => ask(`sport:${x.sport}:${hash(x.q)}`, { tag: nameOf(x.sport), photo: x.sport, q: x.q }, x.right, x.wrong, x.why)),
    // a word against two other words of the same game
    ...CULTURE.sports.flatMap((p) => p.words.map(([w, m], i) => ask(`sport:${p.id}:${w}`, { tag: p.name, photo: p.id, q: w, hint: "What does it mean?" }, cap(m), [1, 2].map((k) => cap(p.words[(i + k) % p.words.length][1])), `One question is all you need: “${p.ask}”`))),
  ];
  const finish = CULTURE.finish.map((x) => ask(`finish:${hash(x.q)}`, { tag: "Finish the line", photo: room(x.q), q: x.q, full: x.q.replace("…", x.right) }, x.right, x.wrong, x.why));
  const flip = [
    ...CULTURE.pop.flatMap((g) => g.items.map((x): Card => ({ id: `flip:${x.id}`, kind: "flip", tag: g.name, front: x.ref, photo: g.photo, big: x.short, body: `${x.src}. ${x.means}` }))),
    ...CULTURE.sports.flatMap((p) => p.names.map(([n, m]): Card => ({ id: `flip:${p.id}:${n}`, kind: "flip", tag: p.name, front: n, photo: p.id, big: cap(m), body: `Didn’t know? Ask: “${p.ask}”` }))),
    ...CULTURE.sayings.filter((s) => s.use === "know").map((s): Card => ({ id: `flip:${s.id}`, kind: "flip", tag: "Office talk", front: `“${s.say}”`, photo: room(s.id), big: s.means, body: `“${s.line}”`, hear: s.line })),
  ];
  // as many to say as to skip, or the thumb learns to go one way
  const skip = CULTURE.sayings.filter((s) => s.use === "skip"), good = mixed(CULTURE.sayings.filter((s) => s.use === "say")).slice(0, skip.length);
  const push = [
    ...skip.map((s): Card => ({ id: `push:${s.id}`, kind: "push", tag: "Say it, or skip it?", say: `“${s.say}”`, right: false, big: s.swap!, body: s.why!, hear: s.swap! })),
    ...good.map((s): Card => ({ id: `push:${s.id}`, kind: "push", tag: "Say it, or skip it?", say: `“${s.say}”`, right: true, big: s.line, body: `It means: ${s.means}.`, hear: s.line })),
  ];
  // Two of the ones that land badly for each good question, so no thumb learns the way
  const nosy = CULTURE.avoid.flatMap((g) => g.items.map((x) => ({ ...x, group: g.name })));
  const avoid = nosy.map((x): Card => hash(`avoid:${x.id}`) % 3 || x.id.startsWith("are-you-pregnant")
    ? { id: `avoid:${x.id}`, kind: "push", tag: x.group, photo: hash(x.id) % 4 ? room(x.id) : "avoid", labels: ["Leave it", "Go ahead"], say: `“${x.say}”`, right: false, head: "Leave it.", big: x.instead, body: `At home: ${x.home} Here: ${x.here}`, hear: x.instead }
    : { id: `avoid:${x.id}`, kind: "push", tag: x.group, photo: hash(x.id) % 4 ? room(x.id) : "avoid", labels: ["Leave it", "Go ahead"], say: `“${x.instead}”`, right: true, head: "Go ahead.", big: x.instead, body: `Better than “${x.say}” Here’s how that one is read: ${x.here}`, hear: x.instead });
  const none = { founder: [], move: [], pair: [], quiz: [], word: [], ear: [], echo: [], act: [], ask: [], saying: [], clip: [], film: [], us: [], tale: [], line: [], better: [], fast: [] };
  // the way it's translated against the way it's said, in two places so no thumb learns one
  const better = [
    ...SPEAK.swaps.map((x): Card => {
      const by = hash(`better:${x.id}`) % 2;
      return { id: `better:${x.id}`, kind: "ask", tag: x.group, photo: room(x.id), q: "Which one sounds like here?", options: turn([{ text: `“${x.here}”`, note: x.why }, { text: `“${x.home}”` }], by), ans: by ? 1 : 0 };
    }),
    ...SPEAK.numbers.map((x) => ask(`number:${x.id}`, { tag: "Numbers", photo: room(x.id), q: x.write, hint: "What do you say?" }, x.say, x.wrong, x.why)),
  ];
  const fast = SPEAK.fast.map((x): Card => x.wrong
    ? ask(`fast:${x.id}`, { tag: x.group, photo: room(x.id), q: `“${x.say}”`, hint: "What do they mean?" }, x.means, wrongFor(x), x.tip ?? `“${x.say}”`)
    : { id: `fast:${x.id}`, kind: "flip", tag: "Fast talk", front: `“${x.say}”`, photo: room(x.id), big: x.means, body: "Hear it at full speed.", hear: x.say, by: "they" });
  return { ...none, better: mixed(better), fast: mixed(fast), office: mixed(office), chat: mixed(chat), ref: mixed(ref), sport: mixed(sport), finish: mixed(finish), flip: mixed(flip), push: mixed(push), avoid: mixed(avoid) };
}
export const indexOf = (pools: Pools) => new Map(Object.values(pools).flat().map((c) => [c.id, c]));

/** 1 right · 0 missed · 2 done, nothing to get wrong. */
export type Mark = 0 | 1 | 2;
export interface FeedDay { rounds: string[][]; marks: Record<string, Mark>; at: number }
export interface FeedLog { seen: string[]; missed: Record<string, number>; days: Record<string, FeedDay> }
export const EMPTY_FEED: FeedLog = { seen: [], missed: {}, days: {} };

/** Deal the next round of the day. Nothing changes when four have been dealt. With a `plan`, every round follows it and there is no last one. */
export function deal(log: FeedLog, day: number, pools: Pools, plan?: readonly Pool[], pick: (slot: Pool, free: Card[]) => Card | undefined = (_, free) => free[0]): FeedLog {
  const today = log.days[day] ?? { rounds: [], marks: {}, at: 0 };
  if (!plan && today.rounds.length >= ROUNDS) return log;
  let seen = new Set(log.seen);
  const used = new Set(today.rounds.flat());
  const round: string[] = [];
  const back = Object.entries(log.missed).filter(([, d]) => day - d >= BACK_AFTER).map(([id]) => id);
  const about = (id: string) => id.slice(id.indexOf(":") + 1); // the same saying, asked another way, waits for another round
  for (const s of plan ?? (today.rounds.length ? LATER : FIRST)) {
    const slot = INSTEAD[s] && !pools[s].some((c) => !seen.has(c.id)) ? INSTEAD[s] : s;
    const pool = pools[slot];
    const free = (c: Card) => !used.has(c.id) && !(plan && slot !== "ask" && round.some((id) => about(id) === about(c.id)));
    // the question after a clip is that clip's own
    const own = slot === "ask" ? pool.find((c) => c.id === `ask:${round[round.length - 1]?.split(":")[1]}`) : undefined;
    const again = pool.find((c) => back.includes(c.id) && free(c));
    let c = own ?? again ?? pick(slot, pool.filter((x) => !seen.has(x.id) && free(x)));
    if (!c) { // this kind has run out: start it again
      seen = new Set([...seen].filter((id) => !pool.some((x) => x.id === id)));
      c = pick(slot, pool.filter(free)) ?? pool[0];
    }
    round.push(c.id);
    used.add(c.id);
    seen.add(c.id);
  }
  const days = Object.fromEntries(Object.entries(log.days).filter(([d]) => Number(d) > day - 90));
  return { ...log, seen: [...seen], days: { ...days, [day]: { ...today, rounds: [...today.rounds, round], at: 0 } } };
}

/** An answer, kept once. A miss comes back; getting it right lets it go. */
export function mark(log: FeedLog, day: number, id: string, m: Mark): FeedLog {
  const d = log.days[day];
  if (!d || id in d.marks) return log;
  const missed = { ...log.missed };
  if (m === 0) missed[id] = day;
  else delete missed[id];
  return { ...log, missed, days: { ...log.days, [day]: { ...d, marks: { ...d.marks, [id]: m } } } };
}
/** The furthest card reached in this round; ROUND means the round is over. */
export function reach(log: FeedLog, day: number, at: number): FeedLog {
  const d = log.days[day];
  return !d || at <= d.at ? log : { ...log, days: { ...log.days, [day]: { ...d, at: Math.min(at, ROUND) } } };
}
/** Days with a round finished. A count of days they came, never of days in a row. */
export const daysPlayed = (log: FeedLog | null) => Object.values(log?.days ?? {}).filter((d) => cardsDone(d) >= ROUND).length;
export const cardsDone = (d?: FeedDay) => (d?.rounds.length ? (d.rounds.length - 1) * ROUND + d.at : 0);
