import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { loadPath } from "../../lib/content/load";
import { LENSES } from "../../lib/content/schemas";
import { deal, EMPTY_FEED, indexOf, poolsAt } from "../../lib/feed";
import { feedFilms } from "../../lib/films";
import { moveClips, WORK_MOVES } from "../../lib/moves";
import { ALL_ITEMS, AXES } from "../../lib/onboarding/config";
import type { Shape } from "../../lib/presence";
import { axisOf, gain, lessonItem, steer } from "../../lib/skills";
import type { Rating } from "../../lib/check";
import { clipId } from "../../lib/speech/clips";
import { LINKED } from "../../lib/watch";

const films = feedFilms();
const flat = Object.fromEntries(AXES.map((a) => [a.id, 50])) as Shape;
const t = z.string().min(3).regex(/^[^"']*$/);
const Move = z.discriminatedUnion("kind", [
  z.strictObject({ id: z.string(), item: z.string(), kind: z.enum(["do", "mean"]), q: t.max(120), right: t.max(76), wrong: z.array(t.max(76)).length(2), why: t }),
  z.strictObject({ id: z.string(), item: z.string(), kind: z.literal("say"), q: t.max(110), ok: z.boolean(), better: t.max(110), why: t }),
]);

describe("work moments", () => {
  it("ten for every lesson, each once", () => {
    for (const m of WORK_MOVES) Move.parse(m);
    expect(new Set(WORK_MOVES.map((m) => m.q)).size).toBe(WORK_MOVES.length);
    for (const i of ALL_ITEMS) expect(WORK_MOVES.filter((m) => m.item === i), i).toHaveLength(10);
  });
  it("nothing gives the answer away: not its length, not one side of the screen", () => {
    const c = WORK_MOVES.filter((m) => m.kind !== "say");
    expect(c.filter((m) => m.right.length > Math.max(...m.wrong.map((w) => w.length))).length / c.length).toBeLessThan(0.45);
    expect(c.filter((m) => m.right.length < Math.min(...m.wrong.map((w) => w.length))).length / c.length).toBeLessThan(0.45);
    const say = WORK_MOVES.filter((m) => m.kind === "say"), ok = say.filter((m) => m.ok).length / say.length;
    expect(ok).toBeGreaterThan(0.35);
    expect(ok).toBeLessThan(0.65);
  });
  it("what it reads aloud is recorded", () => {
    expect(moveClips().filter((c) => !existsSync(`public/audio/${clipId(c.text, c.voice)}.mp3`)).map((c) => c.text)).toEqual([]);
  });
  it("the round is about today's lesson, the level and the lowest skill, for everyone", () => {
    for (const l of LENSES) for (const [height, lesson] of [[0, "0.3"], [2, "2.7"], [4, "4.1"]] as const) {
      const pools = poolsAt(loadPath(l), height, films);
      const low = AXES.find((a) => a.id !== axisOf(lesson))!.id;
      const log = deal(EMPTY_FEED, 1, pools, undefined, steer({}, { ...flat, [low]: 15 }, height, { lesson }));
      const round = log.days[1].rounds[0], by = indexOf(pools), who = `${l} ${lesson}`;
      expect(round.filter((id) => id.startsWith("move:")), who).toHaveLength(5);
      expect(round.filter((id) => id.startsWith(`move:${lesson}:`)), who).toHaveLength(2);
      expect(round.filter((id) => axisOf(lessonItem(id)) === low).length, who).toBeGreaterThanOrEqual(3);
      for (const id of round.filter((x) => x.startsWith("move:"))) expect(Math.abs(Number(lessonItem(id)![0]) - height), `${who}: ${id}`).toBeLessThanOrEqual(2);
      const film = by.get(round[0])!;
      if (Object.entries(LINKED).some(([f, on]) => on.includes(lesson) && films.some((x) => x.id === f && x.clip && x.ask))) expect("film" in film && LINKED[film.film.id], who).toContain(lesson);
    }
  });
  it("a new check is not a gain", () => {
    const at = (measuredAt: number | null, v: number) => ({ now: { ...flat, clarity: v }, measuredAt }) as Rating;
    expect(gain(at(5, 63), at(null, 20), "clarity")).toBe(0);
    expect(gain(at(5, 63), at(5, 60), "clarity")).toBe(3);
  });
});
