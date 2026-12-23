/** "Get the reference": the sayings, small talk, sports and shows people assume you know. The words are in data/culture/culture.json. */
import { z } from "zod";
import raw from "@/data/culture/culture.json";
import type { Voice } from "./speech/clips";

const t = z.string().min(2);
export const Culture = z.strictObject({
  sayings: z.array(z.strictObject({ id: t, say: t, means: t, line: z.string(), use: z.enum(["say", "know", "skip"]), wrong: z.tuple([t, t]), swap: t.optional(), why: t.optional() })
    .refine((s) => (s.use === "skip" ? !!s.swap && !!s.why : !!s.line), "a saying to skip needs a reason and something better; the others need a line")),
  talk: z.array(z.strictObject({ id: t, group: t, where: t, they: t, you: t, ask: t, flop: t, why: t })),
  /** Kind at home, awkward here: what it means there, how it's read here, and what to ask instead. */
  avoid: z.array(z.strictObject({ name: t, items: z.array(z.strictObject({ id: t, say: t, home: t, here: t, instead: t })) })),
  dodge: z.array(z.tuple([t, t])),
  safe: z.array(t),
  leave: z.array(t),
  sports: z.array(z.strictObject({ id: t, name: t, when: t, big: t, how: z.array(t).length(4), know: t, say: t, ask: t, work: z.array(t), words: z.array(z.tuple([t, t])), names: z.array(z.tuple([t, t])) })),
  /** One right answer, two wrong ones, and why. */
  quiz: z.array(z.strictObject({ sport: t, q: t, right: t, wrong: z.tuple([t, t]), why: t })),
  finish: z.array(z.strictObject({ q: t, right: t, wrong: z.tuple([t, t]), why: t })),
  pop: z.array(z.strictObject({ name: t, photo: t, items: z.array(z.strictObject({ id: t, ref: t, src: t, short: t, means: t, wrong: z.tuple([t, t]) })) })),
});
export const CULTURE = Culture.parse(raw);
export type Saying = (typeof CULTURE.sayings)[number];
export type Use = Saying["use"];
export const USE: Record<Use, string> = { say: "Say it", know: "Just know it", skip: "Skip it" };

export const THEM: Voice = "face-m2", YOU: Voice = "face-f3";
/** What the screens read aloud (tools/voice/clips.ts records the same). */
export const cultureClips = (): { text: string; voice: Voice }[] => [
  ...CULTURE.sayings.map((s) => ({ text: s.line || s.swap!, voice: YOU })),
  ...CULTURE.talk.flatMap((x) => [{ text: x.they, voice: THEM }, { text: x.you, voice: YOU }]),
  ...CULTURE.avoid.flatMap((g) => g.items.map((x) => ({ text: x.instead, voice: YOU }))),
  ...CULTURE.dodge.map(([, a]) => ({ text: a, voice: YOU })),
  ...CULTURE.sports.flatMap((x) => [{ text: x.say, voice: YOU }, { text: x.ask, voice: YOU }]),
];
/** The three meanings, the right one in a place that never changes for a saying but isn't a habit. */
export const choices = (s: Saying) => mix(s.id, s.means, s.wrong);
export function mix(id: string, right: string, wrong: readonly string[]): { options: string[]; ans: number } {
  const ans = [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % (wrong.length + 1);
  const options = [...wrong];
  options.splice(ans, 0, right);
  return { options, ans };
}
