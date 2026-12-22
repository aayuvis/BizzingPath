/** Every line of the accent coach with its clip id: npx tsx tools/voice/accent.ts > lines.json */
import { COACH, coachLines } from "../../lib/accent/data";
import { clipId } from "../../lib/speech/clips";

const seen = new Set<string>();
console.log(JSON.stringify(coachLines().map((l) => ({ ...l, id: clipId(l.text, COACH) })).filter((l) => !seen.has(l.id) && seen.add(l.id))));
