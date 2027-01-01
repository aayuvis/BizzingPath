/** The accent coach's bank (data/accent/accent.json): words, the sounds behind them, and each lens's order of work. */
import { z } from "zod";
import raw from "@/data/accent/accent.json";
import daysRaw from "@/data/accent/days.json";
import everyday from "@/data/accent/words.json";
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
/** `watch`: an everyday word opens on its day's sound; its `fix` is the day's, so it has none of its own. */
export type Word = Omit<z.infer<typeof Word>, "heard"> & { heard: Record<Lens, Heard>; watch?: string[]; last?: boolean; /** what it means, when the word doesn’t say so itself */ means?: string };
const Everyday = z.object({
  /** day → its eight words */
  plan: z.record(z.string(), z.array(z.string()).length(8)),
  words: z.array(z.object({ word: z.string(), say: z.array(z.string()).min(1), stress: z.number().int().min(0), group: z.string(), sentence: z.string(), phones: z.array(z.array(z.string()).min(1)), watch: z.array(z.string()) })),
  pairPhones: z.record(z.string(), z.array(z.string())),
});
const t = z.string().min(3);
/** Thirty days, five minutes each (data/accent/days.json). `home`: what that sound is in the country they learned English in. */
const Day = z.strictObject({ id: z.string(), set: z.string(), title: z.string(), how: t, trick: t, look: z.array(z.strictObject({ word: z.string(), hold: z.string() })).min(1).max(2), watch: z.array(z.string()), /** its sound is the last one */ last: z.literal(true).optional(), pairs: z.array(z.tuple([z.string(), z.string()])), home: z.strictObject({ IN: t, CN: t, DE: t, JP: t, KR: t }) });
export type Day = z.infer<typeof Day>;
export const Bank = z.object({ sounds: z.array(Sound), order: z.partialRecord(Lens, z.array(SoundKey)), words: z.array(Word), pairPhones: z.record(z.string(), z.array(z.string())), watch: z.record(SoundKey, z.array(z.string())) });

const bank = Bank.parse(raw), more = Everyday.parse(everyday);
export const DAYS = z.array(Day).parse(daysRaw);
export const wordsOn = (id: string): Word[] => { const d = DAYS.find((x) => x.id === id)!; return more.plan[id].map((w) => ({ ...BANK.words.find((x) => x.word === w)!, watch: d.watch, last: d.last })); };
/** From the United States: no common slip to show, so a word goes by the sound most others meet in it. */
const mainSound = (h: Partial<Record<Lens, Heard>>): SoundKey => {
  const all = Object.values(h).map((x) => x.sound);
  return all.reduce((a, b) => (all.filter((x) => x === b).length > all.filter((x) => x === a).length ? b : a));
};
export const BANK = {
  ...bank,
  order: { ...bank.order, US: bank.sounds.map((s) => s.key) } as Record<Lens, SoundKey[]>,
  words: [
    ...bank.words.map((w): Word => ({ ...w, heard: { ...w.heard, US: { sound: mainSound(w.heard) } } as Record<Lens, Heard> })),
    ...more.words.map((w): Word => ({ ...w, fix: "", heard: Object.fromEntries(Lens.options.map((l) => [l, { sound: "stress" }])) as Record<Lens, Heard> })),
  ],
  pairPhones: { ...bank.pairPhones, ...more.pairPhones },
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
  sides: z.number().min(0).max(1).optional(),
  mid: z.number().min(0).max(1.2).optional(),
  touch: Point.optional(),
  air: z.enum(["pop", "flow"]).optional(),
});
export type Pose = z.infer<typeof Pose>;
export const Mouths = z.record(z.string(), z.object({ label: z.string(), tip: z.string(), voice: z.boolean(), poses: z.array(Pose).min(1).max(2) }));
export const MOUTH = Mouths.parse(mouth);
/** The start of every sound in the coach's clip, and the end of the last, in ms (tools/voice/align.py). */
export const TIMING: Record<string, number[]> = { ...timing };
const learned = new Map<string, Word>();
/** The library's words join in when they are loaded (library.ts), so the mouth can say them too. */
export const learn = (words: Word[], at: Record<string, number[]>) => { for (const w of words) learned.set(w.word, w); Object.assign(TIMING, at); };
export const phonesOf = (w: string) => BANK.words.find((x) => x.word === w)?.phones.flat() ?? learned.get(w)?.phones.flat() ?? BANK.pairPhones[w];
/** The first of BANK.words are work words; the everyday ones follow. */
export const COACH_WORDS = bank.words.length;
export const EVERYDAY_GROUPS = new Set(["Everyday", ...more.words.map((w) => w.group)]);
export const COACH = "coach";
/** Everything the coach says, for the recorder. */
export const coachLines = () => [
  ...BANK.words.map((w) => ({ kind: "word" as const, text: w.word, say: w.say, stress: w.stress })),
  ...BANK.words.map((w) => ({ kind: "sentence" as const, text: w.sentence })),
  ...[...BANK.sounds, ...DAYS].flatMap((s) => s.pairs.flatMap(([a, b]) => [{ kind: "pair" as const, text: a, other: b }, { kind: "pair" as const, text: b, other: a }])),
];
