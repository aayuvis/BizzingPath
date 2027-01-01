/** The business library: the words and phrases beyond the course (tools/voice/library.py makes them). Big, so a screen that needs it asks for it: import("@/lib/accent/library"). */
import { z } from "zod";
import raw from "@/data/accent/library.json";
import timing from "@/data/accent/library-timing.json";
import { Lens } from "../content/schemas";
import { BANK, COACH_WORDS, EVERYDAY_GROUPS, learn, type Word } from "./data";

const Entry = z.strictObject({ word: z.string(), say: z.array(z.string()).min(1), stress: z.number().int().min(0), phones: z.array(z.array(z.string()).min(1)), group: z.string(), sentence: z.string(), means: z.string().optional() });
const heard = Object.fromEntries(Lens.options.map((l) => [l, { sound: "stress" }])) as Word["heard"];
export const LIBRARY: Word[] = z.array(Entry).parse(raw).map((w) => ({ ...w, ...(w.means && { means: w.means[0].toUpperCase() + w.means.slice(1).replace(/\.$/, "") }), fix: "", heard }));
learn(LIBRARY, timing);

/** Everything there is to say, a topic at a time: work first, everyday words last. */
export const ALL = [...BANK.words.slice(0, COACH_WORDS), ...LIBRARY, ...BANK.words.slice(COACH_WORDS)];
/** Business words and phrases, without the everyday ones. */
export const BUSINESS = ALL.filter((w) => !EVERYDAY_GROUPS.has(w.group)).length;
export { EVERYDAY_GROUPS };

/** Words that start with it, then words that hold it, then meanings. */
export function find(text: string): Word[] {
  const q = text.trim().toLowerCase().replace(/'/g, "’");
  if (!q) return [];
  const rank = (w: Word) => { const t = w.word.toLowerCase(); return t.startsWith(q) ? 0 : t.includes(q) ? 1 : q.length > 2 && w.means?.toLowerCase().includes(q) ? 2 : 3; };
  return ALL.map((w) => [rank(w), w] as const).filter(([r]) => r < 3).sort((a, b) => a[0] - b[0]).map(([, w]) => w);
}
