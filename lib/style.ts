/** Your work style: twenty taps, four things. A mirror, not a test: nothing here touches the score. The words are in data/style/style.json. Pure. */
import { z } from "zod";
import raw from "@/data/style/style.json";

const t = z.string().min(3);
const Side = z.strictObject({ name: t, you: t, gift: t, here: t, pressure: t, do: t, me: t, them: t });
const Style = z.strictObject({
  _about: t,
  scales: z.array(z.strictObject({ id: t, name: t, asks: z.array(z.strictObject({ id: t, ask: t, a: t, b: t })).length(5), a: Side, b: Side })).length(4),
  read: z.array(z.strictObject({ scale: t, ask: t, a: t, b: t })).length(4),
});
export const STYLE = Style.parse(raw);
export type Scale = (typeof STYLE.scales)[number];
/** One of each in turn, so nobody can see what is being asked. */
export const ASKS = Array.from({ length: 20 }, (_, i) => STYLE.scales[i % 4].asks[Math.floor(i / 4)]);
export const nextAsk = (a: Record<string, 0 | 1>) => ASKS.findIndex((q) => a[q.id] === undefined);

/** How many of five went to the right side; three or two is a lean, not a type. */
export interface Lean { scale: Scale; n: number; side: "a" | "b"; close: boolean }
export const leans = (a: Record<string, 0 | 1>): Lean[] => STYLE.scales.map((scale) => { const n = scale.asks.filter((q) => a[q.id] === 1).length; return { scale, n, side: n >= 3 ? "b" : "a", close: n === 2 || n === 3 }; });
/** Them and me: where we differ first. */
export const compare = (mine: Lean[], them: Record<string, "a" | "b">) =>
  mine.map((m) => ({ ...m, them: them[m.scale.id], same: them[m.scale.id] === m.side })).sort((x, y) => Number(x.same) - Number(y.same));
export const page = (mine: Lean[]) => ["How to work with me", ...mine.map((m) => m.scale[m.side].me)].join("\n\n");

export const STYLE_STEPS = [
  { id: "you", title: "Your work style", line: "Twenty taps. What you’re like to work with, and how it’s read here.", photo: "2.8", min: 3 },
  { id: "them", title: "Read the other person", line: "Four questions about your boss, or anybody. Then how to work with them.", photo: "1.2", min: 2 },
  { id: "page", title: "How to work with me", line: "Four lines about you, ready to send to a new boss or a new team.", photo: "3.7", min: 2 },
] as const;
export type StyleStep = (typeof STYLE_STEPS)[number]["id"];
