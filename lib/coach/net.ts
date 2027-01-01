/** The coach's own small neural net: reads a sentence, says which situation it sounds like. Made by tools/ask/train.py, runs on the phone, sends nothing. Pure. */
import RULES from "@/data/coach/ask-rules.json";

export interface Net { dim: number; hid: number; classes: string[]; at: Map<string, number>; W1: Float32Array; b1: Float32Array; W2: Float32Array; b2: Float32Array; E: Float32Array }
export interface NetFile { dim: number; hid: number; scale: number[]; classes: string[]; words: string }

export function readNet(j: NetFile, bin: ArrayBuffer): Net {
  const words = j.words.split(" "), C = j.classes.length, n = [j.dim * j.hid, j.hid, j.hid * C, C, words.length * j.dim], raw = new Int8Array(bin);
  if (raw.length !== n.reduce((a, b) => a + b)) throw new Error("ask: the two files don't belong together");
  let from = 0;
  const [W1, b1, W2, b2, E] = n.map((len, k) => { const a = Float32Array.from(raw.subarray(from, from + len), (x) => x * j.scale[k]); from += len; return a; });
  return { dim: j.dim, hid: j.hid, classes: j.classes, at: new Map(words.map((w, i) => [w, i])), W1, b1, W2, b2, E };
}
const SKIP = new Set(RULES.skip), SAME = RULES.same.map(([a, b]) => [new RegExp(a, "g"), b] as const);
/** The same cut as in train.py: tests/unit/net.test.ts holds them together. */
export function tokens(s: string): string[] {
  let t = s.toLowerCase().replace(/’/g, "'");
  for (const [a, b] of SAME) t = t.replace(a, b);
  return (t.replace(/'/g, "").match(/[a-z]+/g) ?? []).filter((w) => !SKIP.has(w));
}
/** The likeliest first, with how sure it is (0 to 1). Empty when it knows none of the words. */
export function think(text: string, n: Net): { id: string; p: number }[] {
  const ids = tokens(text).flatMap((w) => n.at.get(w) ?? []);
  if (!ids.length) return [];
  const x = new Float32Array(n.dim), h = new Float32Array(n.hid), k = Math.sqrt(ids.length);
  for (const i of ids) for (let d = 0; d < n.dim; d++) x[d] += n.E[i * n.dim + d] / k;
  for (let u = 0; u < n.hid; u++) { let s = n.b1[u]; for (let d = 0; d < n.dim; d++) s += x[d] * n.W1[d * n.hid + u]; h[u] = Math.tanh(s); }
  const C = n.classes.length, z = n.classes.map((_, c) => { let s = n.b2[c]; for (let u = 0; u < n.hid; u++) s += h[u] * n.W2[u * C + c]; return s; });
  const top = Math.max(...z), e = z.map((v) => Math.exp(v - top)), sum = e.reduce((a, b) => a + b);
  return e.map((v, c) => ({ id: n.classes[c], p: v / sum })).sort((a, b) => b.p - a.p);
}
