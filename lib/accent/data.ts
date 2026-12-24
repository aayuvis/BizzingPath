/** The accent coach's bank (data/accent/accent.json): words, the sounds behind them, and each lens's order of work. */
import { z } from "zod";
import raw from "@/data/accent/accent.json";
import mouth from "@/data/accent/mouth.json";
import timing from "@/data/accent/timing.json";
import { Lens } from "../content/schemas";

const SoundKey = z.enum(["stress", "vw", "end", "th", "tt", "r", "schwa", "extra", "lr", "fp", "ih"]);
export type SoundKey = z.infer<typeof SoundKey>;
const Sound = z.object({ key: SoundKey, title: z.string(), how: z.string(), trick: z.string(), demo: z.array(z.object({ word: z.string(), hold: z.string() })).min(1), pairs: z.array(z.tuple([z.string(), z.string()])) });
export type Sound = z.infer<typeof Sound>;
const Word = z
  .object({
    word: z.string(),
    say: z.array(z.string()).min(1),
    stress: z.number().int().min(0),
    /** The sounds of each beat (ARPAbet; AX the weak vowel, DX the quick T). */
    phones: z.array(z.array(z.string()).min(1)),
    group: z.string(),
    fix: z.string(),
    sentence: z.string(),
    /** How it is often heard from each country, and the sound behind it. No `as`: nothing much to change. */
    heard: z.partialRecord(Lens, z.object({ sound: SoundKey, as: z.string().optional() })),
  })
  .refine((w) => w.phones.length === w.say.length, "a beat without its sounds")
  .refine((w) => w.stress < w.say.length, "stress outside the word");
type Heard = { sound: SoundKey; as?: string };
export type Word = Omit<z.infer<typeof Word>, "heard"> & { heard: Record<Lens, Heard> };
export const Bank = z.object({ sounds: z.array(Sound), order: z.partialRecord(Lens, z.array(SoundKey)), words: z.array(Word), pairPhones: z.record(z.string(), z.array(z.string())), watch: z.record(SoundKey, z.array(z.string())) });

const bank = Bank.parse(raw);
/** From the United States: no common slip to show, so a word goes by the sound most others meet in it. */
const mainSound = (h: Partial<Record<Lens, Heard>>): SoundKey => {
  const all = Object.values(h).map((x) => x.sound);
  return all.reduce((a, b) => (all.filter((x) => x === b).length > all.filter((x) => x === a).length ? b : a));
};
export const BANK = {
  ...bank,
  order: { ...bank.order, US: bank.sounds.map((s) => s.key) } as Record<Lens, SoundKey[]>,
  words: bank.words.map((w): Word => ({ ...w, heard: { ...w.heard, US: { sound: mainSound(w.heard) } } as Record<Lens, Heard> })),
};

const Point = z.tuple([z.number(), z.number()]);
const Pose = z.object({
  jaw: z.number(),
  tongue: z.tuple([Point, Point, Point, Point, Point]),
  round: z.number().optional(),
  spread: z.number().optional(),
  shut: z.number().optional(),
  bite: z.number().optional(),
  nose: z.number().optional(),
  under: z.number().optional(),
  touch: Point.optional(),
  air: z.enum(["pop", "flow"]).optional(),
});
export type Pose = z.infer<typeof Pose>;
export const Mouths = z.record(z.string(), z.object({ label: z.string(), tip: z.string(), voice: z.boolean(), poses: z.array(Pose).min(1).max(2) }));
export const MOUTH = Mouths.parse(mouth);
/** The start of every sound in the coach's clip, and the end of the last, in ms (tools/voice/align.py). */
export const TIMING: Record<string, number[]> = timing;
export const phonesOf = (w: string) => BANK.words.find((x) => x.word === w)?.phones.flat() ?? BANK.pairPhones[w];
export const COACH = "coach";
/** Everything the coach says, for the recorder. */
export const coachLines = () => [
  ...BANK.words.map((w) => ({ kind: "word" as const, text: w.word, say: w.say, stress: w.stress })),
  ...BANK.words.map((w) => ({ kind: "sentence" as const, text: w.sentence })),
  ...BANK.sounds.flatMap((s) => s.pairs.flatMap(([a, b]) => [{ kind: "pair" as const, text: a, other: b }, { kind: "pair" as const, text: b, other: a }])),
];
