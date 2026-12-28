import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BANK, DAYS, phonesOf, wordsOn } from "@/lib/accent/data";
import { EMPTY, said } from "@/lib/accent/plan";
import { COURSES, finishDay, lineOf, NO_COURSE, nextDay, stepOf, US_DAYS, wordsFor } from "@/lib/course";
import { cultureClips } from "@/lib/culture";
import { speakClips } from "@/lib/speak";
import { clipId } from "@/lib/speech/clips";

const BANNED = /\bwrong\b|streak|\blaw \d|—|visa|religio|caste/i;

describe("Pronounce better", () => {
  it("is thirty days, R and T first, each with a home for five countries", () => {
    expect(DAYS).toHaveLength(30);
    expect(new Set(DAYS.map((d) => d.id)).size).toBe(30);
    expect(DAYS.slice(0, 8).map((d) => d.set)).toEqual([...Array(4).fill("R"), ...Array(4).fill("T and D")]);
  });
  it("teaches a sound its own words have", () => {
    for (const d of DAYS) {
      expect(wordsOn(d.id), d.id).toHaveLength(8);
      if (d.watch.length) for (const w of wordsOn(d.id)) expect(w.phones.flat().some((p) => d.watch.includes(p)), `${d.id} ${w.word}: ${w.phones.flat()}`).toBe(true);
      for (const l of d.look) expect(phonesOf(l.word), `${d.id} ${l.word}`).toContain(l.hold);
      for (const [a, b] of d.pairs) expect(phonesOf(a).join(" "), `${a} / ${b}`).not.toBe(phonesOf(b).join(" "));
    }
  });
  it("deals five a day: the unknown ones first", () => {
    const d = DAYS[0], all = wordsOn(d.id);
    let log = EMPTY;
    for (const day of [1, 2]) for (const w of all.slice(0, 3)) log = said(log, w.word, day);
    expect(wordsFor(d, log).map((w) => w.word)).toEqual(all.slice(3).map((w) => w.word));
  });
  it("more than doubles the words", () => expect(BANK.words.length).toBeGreaterThan(400));
});

describe("Speak like it's from here", () => {
  it("is thirty days of eight, nothing twice, every line recorded", () => {
    expect(US_DAYS).toHaveLength(30);
    const refs = US_DAYS.flatMap((d) => d.steps);
    expect(new Set(refs).size).toBe(240);
    const clips = new Set([...cultureClips(), ...speakClips()].map((c) => c.text));
    for (const d of US_DAYS) {
      expect(d.steps, d.id).toContain(d.use);
      expect(existsSync(`public/art/scene-${d.photo}.webp`), d.id).toBe(true);
      expect(clips.has(lineOf(d.use)), `${d.id}: ${lineOf(d.use)}`).toBe(true);
      expect(new Set(d.steps.map((r) => r[0])).size, d.id).toBeGreaterThan(1);
    }
    for (const r of refs) { const s = stepOf(r); if (s.k === "saying") expect(s.x.use, r).not.toBe("skip"); }
    for (const c of cultureClips()) expect(existsSync(`public/audio/${clipId(c.text, c.voice)}.mp3`), c.text).toBe(true);
  });
});

describe("the days", () => {
  it("are counted once each, in order, never in a row", () => {
    const ids = COURSES.accent.days.map((d) => d.id);
    let l = finishDay(NO_COURSE, "accent", ids[0], 10);
    l = finishDay(l, "accent", ids[2], 14);
    expect(nextDay(ids, l.accent)).toBe(ids[1]);
    expect(finishDay(l, "accent", ids[0], 20)).toBe(l);
    expect(l.americanisms).toEqual({});
    expect(nextDay(ids, Object.fromEntries(ids.map((i) => [i, 1])))).toBeNull();
  });
  it("keep the house rules", () => {
    for (const f of ["data/accent/days.json", "data/culture/days.json", "data/style/style.json"]) expect(readFileSync(f, "utf8").replace(/"wrong"|you-are-wrong/g, ""), f).not.toMatch(BANNED);
  });
});
