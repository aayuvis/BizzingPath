/** The drawn mouth: what shape it is in at any moment of a word. Pure, so it can be tested. */
import { MOUTH, TIMING, phonesOf, type Pose } from "./data";

export interface Shape {
  jaw: number;
  tongue: [number, number][];
  round: number;
  spread: number;
  shut: number;
  bite: number;
  nose: number;
  under: number;
  /** from the front: how high the edges of the tongue are, and its middle (1 = touching, more = out over the teeth) */
  sides: number;
  mid: number;
}
export interface Frame {
  shape: Shape;
  /** index of the sound being made; -1 before and after */
  at: number;
  voice: boolean;
  air: "pop" | "flow" | null;
  touch: [number, number] | null;
}
const high = (p: Pose) => Math.max(0.12, Math.min(0.85, (205 - Math.min(...p.tongue.map((t) => t[1]))) / 110));
const full = (p: Pose): Shape => ({ sides: p.sides ?? high(p), mid: p.mid ?? high(p), jaw: p.jaw, tongue: p.tongue, round: p.round ?? 0, spread: p.spread ?? 0, shut: p.shut ?? 0, bite: p.bite ?? 0, nose: p.nose ?? 0, under: p.under ?? 0 });
/** At rest: lips together, breathing through the nose. */
export const REST: Shape = { ...full(MOUTH.M.poses[0]), nose: 1 };
const mix = (a: Shape, b: Shape, k: number): Shape => {
  const m = (x: number, y: number) => x + (y - x) * k;
  return { jaw: m(a.jaw, b.jaw), tongue: a.tongue.map((p, i) => [m(p[0], b.tongue[i][0]), m(p[1], b.tongue[i][1])]), round: m(a.round, b.round), spread: m(a.spread, b.spread), shut: m(a.shut, b.shut), bite: m(a.bite, b.bite), nose: m(a.nose, b.nose), under: m(a.under, b.under), sides: m(a.sides, b.sides), mid: m(a.mid, b.mid) };
};

interface Key { from: number; to: number; shape: Shape }
const made = new Map<string, Key[]>();
/** Each sound is held for its middle part; between holds the mouth moves. */
function keysOf(word: string): Key[] {
  const hit = made.get(word);
  if (hit) return hit;
  const ph = phonesOf(word);
  const t = TIMING[word];
  const keys: Key[] = [{ from: -1e6, to: t[0] - 60, shape: REST }];
  ph.forEach((p, i) => {
    const poses = MOUTH[p].poses;
    const d = (t[i + 1] - t[i]) / poses.length;
    poses.forEach((q, j) => keys.push({ from: t[i] + d * (j + 0.22), to: t[i] + d * (j + 0.72), shape: full(q) }));
  });
  keys.push({ from: t[ph.length] + 160, to: 1e6, shape: REST });
  made.set(word, keys);
  return keys;
}

export function frameAt(word: string, ms: number): Frame {
  const ph = phonesOf(word);
  const t = TIMING[word];
  const keys = keysOf(word);
  let i = keys.findIndex((k) => ms < k.from);
  if (i < 0) i = keys.length;
  const a = keys[i - 1] ?? keys[0];
  const b = keys[i];
  let shape = a.shape;
  if (b && ms > a.to) {
    const k = (ms - a.to) / (b.from - a.to);
    shape = mix(a.shape, b.shape, k * k * (3 - 2 * k));
  }
  const at = ms < t[0] || ms >= t[ph.length] ? -1 : ph.findIndex((_, n) => ms < t[n + 1]);
  if (at < 0) return { shape, at, voice: false, air: null, touch: null };
  const m = MOUTH[ph[at]];
  const k = (ms - t[at]) / (t[at + 1] - t[at]);
  const pose = m.poses[Math.min(m.poses.length - 1, Math.floor(k * m.poses.length))];
  const pop = pose.air === "pop";
  return { shape, at, voice: m.voice, air: pop ? (k > 0.6 ? "pop" : null) : (pose.air ?? null), touch: k > 0.1 && k < 0.8 ? (pose.touch ?? null) : null };
}

/** One sound held still, to look at. */
export function hold(phone: string): Frame {
  const m = MOUTH[phone];
  const p = m.poses[0];
  return { shape: full(p), at: 0, voice: m.voice, air: p.air ?? null, touch: p.touch ?? null };
}

/** Where two words part: the sound to look at in each. */
export function partAt(a: string, b: string): [number, number] {
  const [x, y] = [phonesOf(a), phonesOf(b)];
  let i = 0;
  while (i < x.length - 1 && i < y.length - 1 && x[i] === y[i]) i++;
  return [i, i];
}

/** The sound a word opens on: the one this country's work is about, else the strong beat's vowel. */
export function watchIn(phones: string[][], stress: number, wanted: string[], end: boolean): number {
  const flat = phones.flat();
  if (end) return flat.length - 1;
  const hit = flat.findIndex((p) => wanted.includes(p));
  if (hit >= 0) return hit;
  const before = phones.slice(0, stress).flat().length;
  const v = phones[stress].findIndex((p) => /^[AEIOU]/.test(p));
  return before + Math.max(0, v);
}
