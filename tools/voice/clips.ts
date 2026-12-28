/** Prints every line to record as JSON [{id, voice, text}]: npx tsx tools/voice/clips.ts */
import { loadJourneyPacks, loadPath } from "../../lib/content/load";
import { LENSES } from "../../lib/content/schemas";
import { CHROME, clipId, clipsOf, NARRATOR } from "../../lib/speech/clips";

import { cultureClips } from "../../lib/culture";
import { momentClips } from "../../lib/coach/moments";
import { interviewClips } from "../../lib/interview";
import { speakClips } from "../../lib/speak";
import { moveClips } from "../../lib/moves";

const all = new Map<string, { id: string; voice: string; text: string }>();
for (const c of [...CHROME.map((text) => ({ text, voice: NARRATOR })), ...cultureClips(), ...speakClips(), ...moveClips(), ...momentClips(), ...interviewClips(), ...LENSES.flatMap((l) => loadPath(l).flatMap(clipsOf)), ...loadJourneyPacks().flatMap(clipsOf)]) {
  const id = clipId(c.text, c.voice);
  const was = all.get(id);
  if (was && was.text !== c.text) throw new Error(`two lines share the id ${id}`);
  all.set(id, { id, ...c });
}
console.log(JSON.stringify([...all.values()]));
