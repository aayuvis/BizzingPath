import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadPath } from "../../lib/content/load";
import { LENSES } from "../../lib/content/schemas";
import { beatsOf, comebackOf, poolFor } from "../../lib/daily";
import { clipId, clipsOf } from "../../lib/speech/clips";

// What each kind of person plays from: contributors, then people who lead.
const paths = LENSES.flatMap((l) => [poolFor(loadPath(l), 1), poolFor(loadPath(l), 3)]);

describe("cut from the lessons", () => {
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
