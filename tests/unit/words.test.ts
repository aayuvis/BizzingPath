import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BANK, COACH, MOUTH, TIMING, phonesOf } from "@/lib/accent/data";
import { ALL, BUSINESS, EVERYDAY_GROUPS, LIBRARY, find } from "@/lib/accent/library";
import { frameAt } from "@/lib/accent/mouth";
import { clipId } from "@/lib/speech/clips";

describe("the business library", () => {
  it("holds a thousand business words and phrases, each once, everyday words not counted", () => {
    expect(BUSINESS).toBeGreaterThanOrEqual(1000);
    expect(new Set(ALL.map((w) => w.word.toLowerCase())).size).toBe(ALL.length);
    expect(ALL.length).toBe(BANK.words.length + LIBRARY.length);
    expect(LIBRARY.every((w) => !EVERYDAY_GROUPS.has(w.group))).toBe(true);
  });
  it("marks one strong beat each, in capitals", () => {
    for (const w of LIBRARY) expect(w.say.map((b, i) => (b === b.toUpperCase() ? i : -1)).filter((i) => i >= 0), w.word).toEqual([w.stress]);
  });
  it("has a recording of every word and its sentence", () => {
    expect(LIBRARY.flatMap((w) => [w.word, w.sentence]).filter((t) => !existsSync(`public/audio/${clipId(t, COACH)}.mp3`))).toEqual([]);
  });
  it("moves the mouth with every one, sound by sound", () => {
    for (const w of LIBRARY) {
      const ph = phonesOf(w.word), t = TIMING[w.word];
      expect(ph, w.word).toEqual(w.phones.flat());
      expect(ph.every((p) => MOUTH[p]), w.word).toBe(true);
      expect(t, w.word).toHaveLength(ph.length + 1);
      expect(t.every((x, i) => i === 0 || x > t[i - 1]), w.word).toBe(true);
      ph.forEach((p, i) => ["P", "B", "M"].includes(p) && expect(frameAt(w.word, (t[i] + t[i + 1]) / 2).shape.shut, `${w.word} ${p}`).toBe(1));
    }
  });
  it("says what the uncommon words and the phrases mean", () => {
    expect(LIBRARY.filter((w) => (w.group === "Uncommon words" || w.group.startsWith("Phrases")) && !w.means).map((w) => w.word)).toEqual([]);
  });
  it("finds a word by its start, its middle or its meaning", () => {
    expect(find("benchm")[0].word).toBe("benchmark");
    expect(find("  ")).toEqual([]);
    expect(find("needle").map((w) => w.word)).toContain("move the needle");
    expect(find("devil's")[0]?.word).toMatch(/devil’s/);
  });
});
