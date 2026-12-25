/** Speak: a sentence brought from home and what people say here instead, fast American speech, and numbers. The words are in data/culture/speak.json. */
import { z } from "zod";
import raw from "@/data/culture/speak.json";
import type { Voice } from "./speech/clips";

const t = z.string().min(2);
const Speak = z.strictObject({
  _about: t,
  /** `home`: the sentence translated. `here`: the same thing, the way it's said here. */
  swaps: z.array(z.strictObject({ id: t, group: t, home: t, here: t, why: t })),
  /** `say`: what the ear gets. `means`: what was said. The ones that mean something else than their words have two wrong guesses. */
  fast: z.array(z.strictObject({ id: t, group: t, say: t, means: t, wrong: z.tuple([t, t]).optional(), tip: t.optional() })),
  numbers: z.array(z.strictObject({ id: t, write: t, say: t, wrong: z.tuple([t, t]), why: t })),
});
export const SPEAK = Speak.parse(raw);
export type Swap = (typeof SPEAK.swaps)[number];
export type Fast = (typeof SPEAK.fast)[number];

const ME: Voice = "face-f3", THEY: Voice = "face-m2";
export const VOICE = { me: ME, they: THEY };
/** Two wrong guesses: its own, or what two others of its group mean. */
export function wrongFor(x: Fast): readonly [string, string] {
  if (x.wrong) return x.wrong;
  const g = SPEAK.fast.filter((y) => y.group === x.group), i = g.indexOf(x);
  return [g[(i + 5) % g.length].means, g[(i + 11) % g.length].means];
}
/** What these screens read aloud (tools/voice/clips.ts records the same). */
export const speakClips = (): { text: string; voice: Voice }[] => [
  ...SPEAK.swaps.map((x) => ({ text: x.here, voice: ME })),
  ...SPEAK.fast.map((x) => ({ text: x.say, voice: THEY })),
];
