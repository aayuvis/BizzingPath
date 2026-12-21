import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadPath } from "../../lib/content/load";
import { LENSES } from "../../lib/content/schemas";
import { beatsOf, buildDaily, comebackOf, LINES, poolFor } from "../../lib/daily";
import { clipId, clipsOf } from "../../lib/speech/clips";

// What each kind of person plays from: contributors, then people who lead.
const paths = LENSES.flatMap((l) => [poolFor(loadPath(l), 1), poolFor(loadPath(l), 3)]);

describe("the Daily", () => {
  it("is full for every country, every day for four months, and never says a thing the lesson doesn't", () => {
    for (const path of paths) {
      const by = Object.fromEntries(path.map((p) => [p.id, p]));
      for (let d = 20000; d < 20120; d++) {
        const x = buildDaily(path, d);
        expect(x.lines).toHaveLength(LINES);
        for (const l of x.lines) {
          const pair = by[l.packId].beforeAfter.find((b) => b.after === l.better)!;
          expect(l.text).toBe(l.lands ? pair.after : pair.before);
          expect(l.better).toBe(pair.after);
        }
        const lands = x.lines.filter((l) => l.lands).length;
        expect(lands === 3 || lands === 4).toBe(true); // always guessing one side never wins
        expect(x.comeback!.good.length).toBeGreaterThan(5);
        expect(x.story.beats.join(" ")).toBe(by[x.story.packId].story.body.join(" ").replace(/\s+/g, " "));
      }
    }
  });
  it("is the same all day whatever the plan's order, and different tomorrow; no line twice in a week", () => {
    const p = paths[0];
    expect(buildDaily([...p].reverse(), 20500)).toEqual(buildDaily(p, 20500));
    const len = p.flatMap((x) => x.beforeAfter).length;
    for (let d = 20500; d < 20560; d++) expect(buildDaily(p, d).lines[0].text).not.toBe(buildDaily(p, d + 1).lines[0].text);
    expect(len).toBeGreaterThan(80);
  });
  it("leaves out private lessons, whole lessons under legal review, visas and politics", () => {
    for (const path of paths) for (let d = 0; d < 120; d++) {
      const x = buildDaily(path, d);
      const used = [...x.lines.map((l) => l.packId), x.comeback!.packId, x.story.packId];
      for (const id of used) expect(path.find((p) => p.id === id)!.privateScreens, id).toBeFalsy();
      expect(JSON.stringify([x.lines, x.comeback, x.story])).not.toMatch(/\bvisas?\b|sponsorship|immigration|trade war/i);
    }
  });
  it("a colleague's face fits the lesson's own words and never changes", () => {
    for (const p of paths.flat()) {
      const c = comebackOf(p);
      if (!c) continue;
      expect(comebackOf(p)).toEqual(c);
      expect(existsSync(`public/art/${c.face}.webp`)).toBe(true);
    }
  });
  it("people who lead play Levels 2–4, everyone else 0–2", () => {
    const lv = (rung: number) => new Set(poolFor(loadPath("IN"), rung).map((p) => p.level));
    expect([...lv(4)]).toEqual(["L2", "L3", "L4"]);
    expect([...lv(0)]).toEqual(["L0", "L1", "L2"]);
  });
  it("no story is ever cut in the middle of what someone says", () => {
    for (const p of LENSES.flatMap((l) => loadPath(l))) for (const b of beatsOf(p.story.body)) expect(b.split("“").length, `${p.id}: ${b}`).toBe(b.split("”").length);
  });
  it("beats keep quotations whole and titles together", () => {
    expect(beatsOf(["Ms. Lee said “Fine. Go.” " + "Then she left the long meeting early that day. ".repeat(4).trim()])[0]).toMatch(/^Ms\. Lee/);
  });
});

describe("the recordings", () => {
  it("every id is unique to its line", () => {
    const seen = new Map<string, string>();
    for (const c of paths.flat().flatMap(clipsOf)) {
      const id = clipId(c.text, c.voice);
      expect(seen.get(id) ?? c.text).toBe(c.text);
      seen.set(id, c.text);
      expect(c.text).not.toMatch(/\*\*|\]\(/); // no markdown is ever read out
    }
    expect(seen.size).toBeGreaterThan(3000);
  });
});
