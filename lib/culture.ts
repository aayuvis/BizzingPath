/** "Get the reference": the sayings, small talk, sports and shows people assume you know. The words are in data/culture/culture.json. */
import { z } from "zod";
import raw from "@/data/culture/culture.json";
import type { Voice } from "./speech/clips";

const t = z.string().min(2);
export const Culture = z.strictObject({
  sayings: z.array(z.strictObject({ id: t, say: t, means: t, line: z.string(), use: z.enum(["say", "know", "skip"]), wrong: z.tuple([t, t]), swap: t.optional(), why: t.optional() })
    .refine((s) => (s.use === "skip" ? !!s.swap && !!s.why : !!s.line), "a saying to skip needs a reason and something better; the others need a line")),
  talk: z.array(z.strictObject({ id: t, where: t, they: t, you: t, ask: t, flop: t, why: t })),
  safe: z.array(t),
  leave: z.array(t),
  sports: z.array(z.strictObject({ id: t, name: t, when: t, big: t, how: z.array(t).length(4), know: t, say: t, ask: t, work: z.array(t) })),
  pop: z.array(z.strictObject({ name: t, items: z.array(z.strictObject({ ref: t, src: t, means: t })) })),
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
  ...CULTURE.sports.flatMap((x) => [{ text: x.say, voice: YOU }, { text: x.ask, voice: YOU }]),
];
/** The three meanings, the right one in a place that never changes for a saying but isn't a habit. */
export function choices(s: Saying): { options: string[]; ans: number } {
  const ans = [...s.id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 3;
  const options: string[] = [...s.wrong];
  options.splice(ans, 0, s.means);
  return { options, ans };
}
