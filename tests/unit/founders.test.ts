import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ABOUT, FACES, NOTES } from "../../lib/founders";
import { journeyById } from "../../lib/journeys";
import { toolById } from "../../lib/tools";
import { deal, EMPTY_FEED, indexOf, poolsAt, type FeedLog } from "../../lib/feed";
import { AXES } from "../../lib/onboarding/config";
import type { Shape } from "../../lib/presence";
import { steer } from "../../lib/skills";
import { feedFilms } from "../../lib/films";
import { loadPath } from "../../lib/content/load";
import { LENSES } from "../../lib/content/schemas";

const items = JSON.parse(readFileSync("content/framework.json", "utf8")).items.map((i: { id: string }) => i.id);

describe("founders' notes", () => {
  it("each leads somewhere real", () => {
    expect(new Set(NOTES.map((n) => n.id)).size).toBe(NOTES.length);
    for (const n of NOTES) {
      expect(!!n.item !== !!n.href, n.id).toBe(true);
      if (n.item) expect(items, n.id).toContain(n.item);
      if (n.href) expect(existsSync(`app/(app)${n.href.to}/page.tsx`) || existsSync(`app${n.href.to}/page.tsx`) || !!toolById(n.href.to.replace("/tools/", "")) || !!journeyById(n.href.to.replace("/journeys/", "")), n.id).toBe(true);
    }
  });
  it("never names a founder, an employer, a colleague's job or an HR matter: this is public", () => {
    expect(JSON.stringify([ABOUT, FACES, NOTES])).not.toMatch(/aayush|amrita|bosch|bromic|thermador|call cent|\bCEO\b|brand director|\bHR\b|escalat|my wife|vishnoi/i);
  });
  it("one a day in the first round, today's lesson first, each told once; then the place goes to a word", () => {
    const flat = Object.fromEntries(AXES.map((a) => [a.id, 50])) as Shape;
    for (const [lens, height, lesson] of [["IN", 4, "1.1"], ["DE", 1, "3.11"], ["US", 2, "2.3"]] as const) {
      const pools = poolsAt(loadPath(lens), height, feedFilms()), by = indexOf(pools), n = pools.founder.length;
      expect(n).toBeGreaterThanOrEqual(NOTES.length - 1);
      let log: FeedLog = EMPTY_FEED;
      const told: string[] = [];
      for (let d = 1; d <= n + 3; d++) {
        for (let r = 0; r < 4; r++) log = deal(log, d, pools, undefined, steer({}, flat, height, { lesson }));
        const notes = log.days[d].rounds.map((x) => x.filter((id) => id.startsWith("note:")));
        expect(notes.map((x) => x.length), `${lens} day ${d}`).toEqual([d <= n ? 1 : 0, 0, 0, 0]);
        if (d > n) expect(pools.word.some((c) => c.id === log.days[d].rounds[0][5])).toBe(true);
        told.push(...notes[0]);
      }
      expect(new Set(told).size).toBe(n);
      const first = by.get(told[0])!;
      expect(first.kind === "note" && first.item, lens).toBe(lesson);
      expect(first.kind === "note" && first.to?.to).toMatch(new RegExp(`/lesson/${lens}-.*-${lesson.replace(".", "\\.")}$`));
    }
  });
  it("nothing the app shows or serves names them", () => {
    const names = /aayush|amrita|vishnoi/i;
    for (const lens of LENSES) expect(JSON.stringify(loadPath(lens))).not.toMatch(names);
    for (const f of readdirSync("public/art")) expect(f).not.toMatch(names);
  });
  it("every founder's own pictures exist, small and large", () => {
    for (const p of FACES) for (const x of [p, p.replace(".webp", "-lg.webp")]) expect(existsSync(`public${x}`), x).toBe(true);
  });
  it("every story has a picture, small and card-sized", () => {
    for (const n of NOTES) for (const f of [n.photo!, n.photo!.replace(".webp", "-lg.webp")]) expect(existsSync(`public${f}`), `${n.id} ${f}`).toBe(true);
    expect(new Set(NOTES.map((n) => n.photo)).size).toBeGreaterThanOrEqual(4);
  });
});
