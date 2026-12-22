import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BANK, COACH, coachLines } from "@/lib/accent/data";
import { EMPTY, known, said, setFor } from "@/lib/accent/plan";
import { shapeOf, peakOf } from "@/lib/accent/mic";
import { LENSES } from "@/lib/content/schemas";
import { clipId } from "@/lib/speech/clips";

describe("accent bank", () => {
  it("marks one strong beat a word, and it is the one in capitals", () => {
    for (const w of BANK.words) expect(w.say.map((b, i) => (b === b.toUpperCase() ? i : -1)).filter((i) => i >= 0), w.word).toEqual([w.stress]);
  });
  it("has every word once, and every country for each", () => {
    expect(new Set(BANK.words.map((w) => w.word)).size).toBe(BANK.words.length);
    for (const w of BANK.words) expect(Object.keys(w.heard).sort()).toEqual([...LENSES].sort());
  });
  it("never shows the American form as what is heard", () => {
    for (const w of BANK.words) for (const l of LENSES) expect(w.heard[l].as, `${w.word} ${l}`).not.toBe(w.say.join("-"));
  });
  it("calls every heard form by a sound that has a tip", () => {
    const keys = new Set(BANK.sounds.map((s) => s.key));
    for (const w of BANK.words) for (const l of LENSES) expect(keys.has(w.heard[l].sound)).toBe(true);
  });
  it("has a recording for every line the coach says", () => {
    expect(coachLines().filter((l) => !existsSync(`public/audio/${clipId(l.text, COACH)}.mp3`)).map((l) => l.text)).toEqual([]);
  });
});

describe("accent plan", () => {
  it("gives five different words, over more than one sound, for every country", () => {
    for (const l of LENSES) {
      const s = setFor(l, EMPTY, 100);
      expect(new Set(s.map((w) => w.word)).size).toBe(5);
      expect(new Set(s.map((w) => w.heard[l].sound)).size).toBeGreaterThan(2);
    }
  });
  it("counts a word as known only on a second day, then stops asking for it", () => {
    let log = said(said(EMPTY, "strategy", 100), "strategy", 100);
    expect(known(log, "strategy")).toBe(false);
    expect(setFor("IN", log, 101)[0].word).toBe("strategy");
    log = said(log, "strategy", 101);
    expect(known(log, "strategy")).toBe(true);
    for (let d = 102; d < 104; d++) expect(setFor("IN", log, d).map((w) => w.word)).not.toContain("strategy");
  });
  it("still deals five when everything is known", () => {
    const words = Object.fromEntries(BANK.words.map((w) => [w.word, { n: 2, day: 1 }]));
    expect(setFor("JP", { words, ear: {} }, 9)).toHaveLength(5);
  });
});

describe("loudness shape", () => {
  const tone = (amps: number[]) => Float32Array.from({ length: amps.length * 4000 }, (_, i) => amps[Math.floor(i / 4000)] * Math.sin(i / 5));
  it("finds the loud beat, early or late, whatever the silence around it", () => {
    expect(peakOf(shapeOf(tone([0, 0, 0.9, 0.2, 0.2, 0, 0, 0])))).toBeLessThan(0.4);
    expect(peakOf(shapeOf(tone([0, 0.2, 0.2, 0.9, 0])))).toBeGreaterThan(0.6);
  });
  it("says nothing about silence", () => expect(shapeOf(tone([0, 0.001, 0]))).toEqual([]));
});
