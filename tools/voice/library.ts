/** The library's lines with their clip ids: python3 tools/voice/library.py --all --lines > words.json && npx tsx tools/voice/library.ts words.json > lines.json */
import { readFileSync } from "node:fs";
import { COACH } from "../../lib/accent/data";
import { clipId } from "../../lib/speech/clips";

const words = JSON.parse(readFileSync(process.argv[2], "utf8")) as { word: string; say: string[]; stress: number; sentence: string; star?: number }[];
const lines = words.flatMap((w) => [
  { kind: w.word.includes(" ") ? "phrase" : "word", text: w.word, say: w.say, stress: w.stress, star: w.star },
  { kind: "sentence", text: w.sentence },
]);
const seen = new Set<string>();
console.log(JSON.stringify(lines.map((l) => ({ ...l, id: clipId(l.text, COACH) })).filter((l) => !seen.has(l.id) && seen.add(l.id))));
