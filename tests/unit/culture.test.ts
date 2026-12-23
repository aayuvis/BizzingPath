import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { choices, CULTURE, cultureClips } from "../../lib/culture";
import { clipId } from "../../lib/speech/clips";

describe("Get the reference", () => {
  it("each saying is listed once, has three different meanings, and the right one has no habit", () => {
    const all = CULTURE.sayings;
    expect(new Set(all.map((s) => s.id)).size).toBe(all.length);
    const at = [0, 0, 0];
    for (const s of all) { const c = choices(s); expect(c.options[c.ans]).toBe(s.means); expect(new Set(c.options).size, s.say).toBe(3); at[c.ans]++; }
    for (const n of at) expect(n / all.length).toBeGreaterThan(0.2);
    expect(all.length % 13).not.toBe(0); // the screen steps through by thirteen: every one comes round
  });
  it("a sport only names sayings that are explained, and has its photograph", () => {
    for (const x of CULTURE.sports) {
      for (const w of x.work) expect(CULTURE.sayings.some((s) => s.say === w), w).toBe(true);
      expect(existsSync(`public/art/culture-${x.id}.webp`)).toBe(true);
    }
  });
  it("every line it reads aloud is recorded in an American voice", () => {
    expect(cultureClips().filter((c) => !existsSync(`public/audio/${clipId(c.text, c.voice)}.mp3`)).map((c) => c.text)).toEqual([]);
  });
});
