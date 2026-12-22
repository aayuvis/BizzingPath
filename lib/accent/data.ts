/** The accent coach's bank (data/accent/accent.json): words, the sounds behind them, and each lens's order of work. */
import { z } from "zod";
import raw from "@/data/accent/accent.json";
import { Lens } from "../content/schemas";

const SoundKey = z.enum(["stress", "vw", "end", "th", "tt", "r", "schwa", "extra", "lr", "fp", "ih"]);
export type SoundKey = z.infer<typeof SoundKey>;
const Sound = z.object({ key: SoundKey, title: z.string(), how: z.string(), trick: z.string(), pairs: z.array(z.tuple([z.string(), z.string()])) });
export type Sound = z.infer<typeof Sound>;
const Word = z
  .object({
    word: z.string(),
    say: z.array(z.string()).min(1),
    stress: z.number().int().min(0),
    group: z.string(),
    fix: z.string(),
    sentence: z.string(),
    /** How it is often heard from each country, and the sound behind it. No `as`: nothing much to change. */
    heard: z.record(Lens, z.object({ sound: SoundKey, as: z.string().optional() })),
  })
  .refine((w) => w.stress < w.say.length, "stress outside the word");
export type Word = z.infer<typeof Word>;
export const Bank = z.object({ sounds: z.array(Sound), order: z.record(Lens, z.array(SoundKey)), words: z.array(Word) });

export const BANK = Bank.parse(raw);
export const COACH = "coach";
/** Everything the coach says, for the recorder. */
export const coachLines = () => [
  ...BANK.words.map((w) => ({ kind: "word" as const, text: w.word, say: w.say, stress: w.stress })),
  ...BANK.words.map((w) => ({ kind: "sentence" as const, text: w.sentence })),
  ...BANK.sounds.flatMap((s) => s.pairs.flatMap(([a, b]) => [{ kind: "pair" as const, text: a, other: b }, { kind: "pair" as const, text: b, other: a }])),
];
