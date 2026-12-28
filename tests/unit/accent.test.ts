import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BANK, COACH, coachLines } from "@/lib/accent/data";
import { MOUTH, TIMING, phonesOf } from "@/lib/accent/data";
import { frameAt, hold, partAt, watchIn } from "@/lib/accent/mouth";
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

describe("the drawn mouth", () => {
  const said = [...BANK.words.map((w) => w.word), ...BANK.sounds.flatMap((s) => [...s.pairs.flat(), ...s.demo.map((d) => d.word)])];
  it("knows every sound of every word, and when each is said", () => {
    for (const w of said) {
      const ph = phonesOf(w);
      expect(ph.every((p) => MOUTH[p]), w).toBe(true);
      expect(TIMING[w], w).toHaveLength(ph.length + 1);
      expect(TIMING[w].every((t, i, a) => i === 0 || t > a[i - 1]), w).toBe(true);
    }
  });
  it("makes the shapes that matter", () => {
    const s = (p: string) => hold(p).shape;
    expect([s("P").shut, s("B").shut, s("M").shut]).toEqual([1, 1, 1]);
    expect(s("V").bite).toBe(1);
    expect(s("W").bite).toBe(0);
    expect(s("W").round).toBe(1);
    expect(s("TH").tongue[0][0]).toBeLessThan(95); // through the teeth
    expect(s("S").tongue[0][0]).toBeGreaterThan(110); // behind them
    expect(hold("L").touch).toBeTruthy();
    expect(hold("R").touch).toBeNull();
    expect(["M", "N", "NG"].every((p) => s(p).nose === 1)).toBe(true);
    expect(s("AA").jaw).toBeGreaterThan(s("IY").jaw * 4);
    expect([hold("Z").voice, hold("S").voice]).toEqual([true, false]);
  });
  it("shuts the lips on every p, b and m, and moves without jumps", () => {
    for (const w of said) {
      const t = TIMING[w];
      phonesOf(w).forEach((p, i) => ["P", "B", "M"].includes(p) && expect(frameAt(w, (t[i] + t[i + 1]) / 2).shape.shut, `${w} ${p}`).toBe(1));
      for (let ms = 0; ms < t[t.length - 1] + 300; ms += 4) {
        const [a, b] = [frameAt(w, ms).shape.tongue, frameAt(w, ms + 4).shape.tongue];
        expect(Math.max(...a.map((p, i) => Math.hypot(p[0] - b[i][0], p[1] - b[i][1]))), `${w} ${ms}`).toBeLessThan(26);
      }
    }
  });
  it("opens on the sound this country works on", () => {
    const v = BANK.words.find((w) => w.word === "development")!;
    expect(v.phones.flat()[watchIn(v.phones, v.stress, ["V", "W"], false)]).toBe("V");
    expect(v.phones.flat()[watchIn(v.phones, v.stress, [], false)]).toBe("EH");
    expect(partAt("bad", "bat")).toEqual([2, 2]);
  });
  it("can show every demo sound", () => {
    for (const s of BANK.sounds) for (const d of s.demo) expect(phonesOf(d.word), `${s.key} ${d.word}`).toContain(d.hold);
  });
});

describe("the tongue from the front", () => {
  it("R lifts the sides and leaves the tip free; L does the opposite; T and D seal all round", () => {
    const at = (p: string) => hold(p).shape;
    for (const p of ["R", "ER"]) expect([at(p).sides, at(p).mid < 0.8, at(p).under]).toEqual([1, true, 1]);
    expect(at("L").mid).toBe(1);
    expect(at("L").sides).toBeLessThan(0.4);
    for (const p of ["T", "D", "N"]) expect([at(p).sides, at(p).mid]).toEqual([1, 1]);
    for (const p of Object.keys(MOUTH)) for (const v of [at(p).sides, at(p).mid]) expect(v >= 0 && v <= 1.2, p).toBe(true);
  });
});
