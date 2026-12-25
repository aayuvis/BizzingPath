import { existsSync, readFileSync } from "node:fs";
import { clipId } from "@/lib/speech/clips";
import { describe, expect, it } from "vitest";
import { choices, current, dayName, drop, GROUPS, homeLine, isOver, momentClips, MOMENTS, notYet, open, parts, plan, planOf, spoken, wentHow, yourVoice, type Entry } from "@/lib/coach/moments";
import { loadPath } from "@/lib/content/load";
import { LENSES } from "@/lib/content/schemas";

const uniq = (x: string[]) => expect(new Set(x).size).toBe(x.length);

describe("Coach: the moments", () => {
  it("twenty-six of them, each with its own picture and no name used twice", () => {
    uniq(MOMENTS.map((m) => m.id));
    uniq(MOMENTS.map((m) => m.photo));
    uniq(MOMENTS.map((m) => m.name));
    uniq(MOMENTS.map((m) => m.short));
    expect(GROUPS).toHaveLength(6);
    for (const m of MOMENTS) {
      for (const f of [m.photo, m.face]) expect(existsSync(`public/art/${f}.webp`), f).toBe(true);
      for (const l of [m.start.opts, m.worry.opts, m.replies, m.well.opts, m.mixed.opts]) uniq(l.map((x) => x.id));
      for (const w of m.worry.opts) { uniq(w.first); for (const id of w.first) expect(m.replies.some((r) => r.id === id), `${m.id} ${id}`).toBe(true); }
    }
  });

  it("every pair of taps gives a whole plan, the matching replies first, and something to say on the card", () => {
    for (const m of MOMENTS) for (const a of m.start.opts) for (const b of m.worry.opts) {
      const p = planOf(m, [a.id, b.id]);
      expect(p.say).toBe(a.say);
      expect(p.tip).toBe(b.tip);
      expect(p.replies.map((r) => r.id).sort()).toEqual(m.replies.map((r) => r.id).sort());
      expect(p.replies.slice(0, 2).map((r) => r.id)).toEqual(b.first);
      expect(spoken(p.say)).not.toMatch(/[{}]/);
      expect(p.replies.some((r) => r.you)).toBe(true);
      expect(spoken(p.say).length, "short enough for the card").toBeLessThan(190);
    }
  });

  it("the rehearsal and the line about home exist for all six countries", () => {
    for (const lens of LENSES) {
      const path = loadPath(lens);
      for (const m of MOMENTS) {
        const p = path.find((x) => x.itemId === m.lesson);
        expect(p?.roleplay, `${lens} ${m.lesson}`).toBeTruthy();
        const line = homeLine(p!.compare!, m.home[lens]);
        expect(line, `${lens} ${m.id}`).toHaveLength(2);
        expect(line!.flat().every(Boolean)).toBe(true);
      }
    }
  });

  it("two answers to every line: they differ, the good one has no favorite place, and the coach says how the other is taken", () => {
    let first = 0, n = 0;
    for (const m of MOMENTS) m.replies.forEach((r, i) => {
      const c = choices(r, i);
      expect(c.map((x) => x.right).sort()).toEqual([false, true]);
      expect(c[0].text).not.toBe(c[1].text);
      expect(Math.max(...c.map((x) => spoken(x.text).length)), `${m.id} ${r.id}`).toBeLessThan(190);
      if (c[0].right) first++;
      n++;
    });
    expect(first / n).toBeGreaterThan(0.4);
    expect(first / n).toBeLessThan(0.6);
  });

  it("you never sound like the person in front of you, and every line is recorded", () => {
    const have = new Set(JSON.parse(readFileSync("public/audio/index.json", "utf8")) as string[]);
    expect(momentClips().filter((c) => !have.has(clipId(c.text, c.voice)) || !existsSync(`public/audio/${clipId(c.text, c.voice)}.mp3`)).map((c) => c.text)).toEqual([]);
    const list = momentClips().map((c) => c.text);
    for (const m of MOMENTS) for (const o of m.start.opts) expect(list).toContain(spoken(o.say));
    for (const m of MOMENTS) expect(yourVoice(m)).not.toBe(m.face);
  });

  it("plain words: nothing from a consultant, no guilt, nothing the app may not say", () => {
    const all = JSON.stringify(MOMENTS);
    expect(all).not.toMatch(/\b(lands?|landed|leverage|synergy|stakeholder|align|journey|streak|empower|impactful|visa|green card|immigration|lawyer|sue|lazy|shame|foreign|accent)\b/i);
    expect(all).not.toMatch(/['"]s\b|—/);
  });
});

describe("Coach: what is kept", () => {
  const e: Entry = { id: "raise", picks: ["year", "no"], due: 103, at: 100 };
  it("changing an answer keeps one; after it's over, a new one", () => {
    const one = plan(plan([], e), { ...e, due: 104 });
    expect(one).toEqual([{ ...e, due: 104 }]);
    const done = wentHow(one, "raise", "well", "date");
    expect(open(done)).toEqual([]);
    const two = plan(done, { ...e, at: 200, due: null });
    expect(two).toHaveLength(2);
    expect(current(two, "raise")!.at).toBe(200);
    expect(drop(two, "raise")).toEqual(done);
    expect(drop(done, "raise")).toEqual(done);
  });
  it("asks from the day after, and again in three days if it hasn't happened", () => {
    expect([102, 103, 104].map((d) => isOver(e, d))).toEqual([false, false, true]);
    const [later] = notYet([e], "raise", 104);
    expect([106, 107].map((d) => isOver(later, d))).toEqual([false, true]);
    expect(isOver({ ...e, due: null }, 999)).toBe(false);
  });
  it("only taps and days", () => {
    expect(Object.keys(plan([], e)[0]).sort()).toEqual(["at", "due", "id", "picks"]);
  });
  it("says the day the way people do", () => {
    // day 0 was a Thursday
    expect([dayName(7, 7), dayName(8, 7), dayName(9, 7), dayName(6, 7), dayName(3, 7)]).toEqual(["today", "tomorrow", "Saturday", "yesterday", "4 days ago"]);
    expect(parts("I’m at {78}.")).toEqual([["I’m at ", false], ["78", true], [".", false]]);
  });
});
