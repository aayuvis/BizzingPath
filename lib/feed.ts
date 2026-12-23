/**
 * "Swipe": a feed that ends. Rounds of twelve, at most four a day (owner, 22 Dec 2026).
 * Each round: something to watch first, then eight things to do, two to read, one line to use today.
 * Pure: it SELECTS from the lessons, the films, the accent bank, the notes and the US pages,
 * and never writes a line of its own. A card comes back only when its kind has run out, or
 * when it was missed (three days later).
 */
import type { LessonPack } from "./content/schemas";
import { BANK, type Word } from "./accent/data";
import { choices, CULTURE, USE } from "./culture";
import { beatsOf, cap, comebackOf, type Comeback } from "./daily";
import { NOTES } from "./founders";
import { BASICS, REGIONS } from "./usa";
import { INDUSTRIES, MOMENTS, MORE_CITIES, YEAR } from "./usa-work";

export const ROUND = 12;
export const ROUNDS = 4;
export const BACK_AFTER = 3; // days until a missed card returns

export interface FeedFilm { id: string; title: string; line: string; poster: string; dur: number; clip: boolean; ask: { q: string; ans: number; opts: [string, string][] } | null }
/** A cartoon (public/watch/toons.json): dealt as a clip, with its own question after it. */
export interface ToonInfo { id: string; title: string; line: string; poster: string; dur: number; ask: NonNullable<FeedFilm["ask"]> }
export interface Option { text: string; note?: string }
interface Base { id: string }
export type Card =
  | (Base & { kind: "pair"; packId: string; topic: string; text: string; lands: boolean; better: string; note: string | null })
  | (Base & { kind: "quiz" | "ask" | "saying"; tag: string; q: string; options: Option[]; ans: number; why?: string; packId?: string; topic?: string })
  | (Base & { kind: "word"; word: Word })
  | (Base & { kind: "ear"; pair: [string, string]; said: 0 | 1 })
  | (Base & { kind: "echo" | "line"; packId: string; text: string })
  | (Base & { kind: "talk"; c: Comeback })
  | (Base & { kind: "region"; ask: string; line: string; region: string; choices: string[]; keep: string })
  | (Base & { kind: "clip" | "film"; film: FeedFilm })
  | (Base & { kind: "city"; name: string; region: string; x: number; y: number; line: string })
  | (Base & { kind: "fact"; tag: string; title: string; body: string; doThis: string; tab: string })
  | (Base & { kind: "story"; packId: string; title: string; beats: string[]; lesson: string })
  | (Base & { kind: "note"; title: string; quote: string; tryThis: string; route: string[]; noteId: string });

/** What a slot can ask for. A slot draws from one pool; some pools mix kinds. */
export type Pool = "pair" | "quiz" | "word" | "ear" | "echo" | "act" | "ask" | "saying" | "clip" | "film" | "us" | "tale" | "line";
export type Pools = Record<Pool, Card[]>;

const FIRST: Pool[] = ["clip", "ask", "pair", "word", "us", "quiz", "ear", "echo", "tale", "saying", "act", "line"];
const LATER: Pool[] = ["film", "pair", "word", "quiz", "us", "ear", "echo", "saying", "tale", "pair", "act", "line"];
export const DOING: Pool[] = ["pair", "word", "ask", "quiz", "ear", "echo", "act", "saying"];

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
  const said = packs.flatMap((p) => p.phrases.map((x, i) => ({ packId: p.id, i, text: x.text }))).filter((x) => !OFF.test(x.text) && !/eye-yoosh/.test(x.text) && whole(x.text) && x.text.length >= 14 && x.text.length <= 110 && !/[_[…]|\.\.\./.test(x.text));
  const talk = packs.flatMap((p): Card[] => { const c = comebackOf(p); return c ? [{ id: `talk:${p.id}`, kind: "talk", c }] : []; });
  const region = MOMENTS.flatMap((m) => m.lines.map(([r, line]): Card => ({ id: `region:${m.id}:${r}`, kind: "region", ask: m.ask, line, region: r, choices: m.lines.map(([x]) => x), keep: m.keep })));
  const saying = REGIONS.map((r, i): Card => {
    const wrong = [REGIONS[(i + 4) % REGIONS.length], REGIONS[(i + 7) % REGIONS.length]];
    const by = hash(`saying:${r.id}`) % 3;
    return { id: `saying:${r.id}`, kind: "saying", tag: `You hear this in: ${r.name}`, q: r.hear.line, options: turn([r, ...wrong], by).map((x) => ({ text: x.hear.means })), ans: (3 - by) % 3 };
  });
  // The office sayings, each with its verdict, and small talk: which answer opens the door?
  const office = CULTURE.sayings.map((s): Card => {
    const { options, ans } = choices(s);
    const more = s.swap ? `${USE[s.use]}. ${s.why} Better: “${s.swap}”` : `${USE[s.use]}. “${s.line}”`;
    return { id: `office:${s.id}`, kind: "saying", tag: "You hear this at work", q: `“${s.say}”`, options: options.map((text, i) => (i === ans ? { text, note: more } : { text })), ans };
  });
  const chat = CULTURE.talk.map((x): Card => {
    const by = hash(`chat:${x.id}`) % 2;
    return { id: `chat:${x.id}`, kind: "ask", tag: x.where, q: `“${x.they}”`, options: turn([{ text: `${x.you} ${x.ask}`, note: x.why }, { text: x.flop }], by), ans: by ? 1 : 0 };
  });
  return {
    pair: mixed(pair as Card[]),
    quiz: mixed(quiz),
    word: mixed(BANK.words.map((word): Card => ({ id: `word:${word.word}`, kind: "word", word }))),
    ear: mixed(BANK.sounds.flatMap((s) => s.pairs).map((p): Card => ({ id: `ear:${p[0]}/${p[1]}`, kind: "ear", pair: [p[0], p[1]], said: (hash(p.join()) % 2) as 0 | 1 }))),
    echo: mixed(said.filter((x) => x.i % 2 === 0).map((x): Card => ({ id: `echo:${x.packId}:${x.i}`, kind: "echo", packId: x.packId, text: x.text }))),
    line: mixed(said.filter((x) => x.i % 2 === 1).map((x): Card => ({ id: `line:${x.packId}:${x.i}`, kind: "line", packId: x.packId, text: x.text }))),
    act: mixed([...talk, ...region]),
    saying: mixed([...saying, ...office, ...chat]),
    clip: films.filter((f) => f.clip && f.ask).map((film): Card => ({ id: `clip:${film.id}`, kind: "clip", film })),
    ask: films.filter((f) => f.clip && f.ask).map((f): Card => ({ id: `ask:${f.id}`, kind: "ask", tag: f.title, q: f.ask!.q, options: f.ask!.opts.map(([text, note]) => ({ text, note })), ans: f.ask!.ans })),
    film: mixed(films.filter((f) => !f.clip).map((film): Card => ({ id: `film:${film.id}`, kind: "film", film }))),
    us: mixed([
      ...REGIONS.flatMap((r) => [...r.cities, ...MORE_CITIES[r.id]].map(([name, x, y, line]): Card => ({ id: `city:${name}`, kind: "city", name, region: r.id, x, y, line }))),
      ...BASICS.map((b): Card => ({ id: `fact:${b.title}`, kind: "fact", tag: b.group, title: b.title, body: b.body, doThis: b.doThis, tab: "business" })),
      ...YEAR.map((m): Card => ({ id: `fact:${m.month}`, kind: "fact", tag: "The work year", title: `${m.month}: ${m.mood}`, body: m.what, doThis: m.doThis, tab: "year" })),
      ...CULTURE.sports.map((p): Card => ({ id: `fact:sport-${p.id}`, kind: "fact", tag: `${p.name}: ${p.when}`, title: p.name, body: p.big, doThis: `Ask: “${p.ask}”`, tab: "sports" })),
      ...CULTURE.pop.flatMap((g) => g.items.map((x): Card => ({ id: `fact:pop-${x.ref}`, kind: "fact", tag: x.src, title: x.ref, body: x.means, doThis: "Didn’t get it? Ask, “What’s that from?” People love explaining.", tab: "pop" }))),
      ...INDUSTRIES.map((n): Card => ({ id: `fact:${n.name}`, kind: "fact", tag: n.where, title: n.name, body: n.counts, doThis: n.watch, tab: "industries" })),
    ]),
    tale: mixed([
      ...packs.filter((p) => !OFF.test(p.story.body.join(" "))).map((p): Card => ({ id: `story:${p.id}`, kind: "story", packId: p.id, title: p.story.title, beats: beatsOf(p.story.body), lesson: cap(p.story.lesson ?? "") })),
      ...NOTES.map((n): Card => ({ id: `note:${n.id}`, kind: "note", title: n.title, quote: n.quote[0], tryThis: n.tryThis, route: n.route, noteId: n.id })),
    ]),
  };
}
export const indexOf = (pools: Pools) => new Map(Object.values(pools).flat().map((c) => [c.id, c]));

/** 1 right · 0 missed · 2 done, nothing to get wrong. */
export type Mark = 0 | 1 | 2;
export interface FeedDay { rounds: string[][]; marks: Record<string, Mark>; at: number }
export interface FeedLog { seen: string[]; missed: Record<string, number>; days: Record<string, FeedDay> }
export const EMPTY_FEED: FeedLog = { seen: [], missed: {}, days: {} };

/** Deal the next round of the day. Nothing changes when four have been dealt. */
export function deal(log: FeedLog, day: number, pools: Pools): FeedLog {
  const today = log.days[day] ?? { rounds: [], marks: {}, at: 0 };
  if (today.rounds.length >= ROUNDS) return log;
  let seen = new Set(log.seen);
  const used = new Set(today.rounds.flat());
  const round: string[] = [];
  const back = Object.entries(log.missed).filter(([, d]) => day - d >= BACK_AFTER).map(([id]) => id);
  for (const slot of today.rounds.length ? LATER : FIRST) {
    const pool = pools[slot];
    const free = (c: Card) => !used.has(c.id);
    // the question after a clip is that clip's own
    const own = slot === "ask" ? pool.find((c) => c.id === `ask:${round[round.length - 1]?.split(":")[1]}`) : undefined;
    const again = pool.find((c) => back.includes(c.id) && free(c));
    let c = own ?? again ?? pool.find((x) => !seen.has(x.id) && free(x));
    if (!c) { // this kind has run out: start it again
      seen = new Set([...seen].filter((id) => !pool.some((x) => x.id === id)));
      c = pool.find(free) ?? pool[0];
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
export const cardsDone = (d?: FeedDay) => (d?.rounds.length ? (d.rounds.length - 1) * ROUND + d.at : 0);
