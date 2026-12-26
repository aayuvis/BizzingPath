import { describe, expect, it } from "vitest";
import { loadPath } from "../../lib/content/load";
import { LENSES } from "../../lib/content/schemas";
import { poolFor } from "../../lib/daily";
import { BACK_AFTER, cardsDone, deal, DOING, EMPTY_FEED, indexOf, mark, poolsOf, reach, ROUND, ROUNDS, type Card, type FeedLog } from "../../lib/feed";
import { feedFilms } from "../../lib/films";

const films = feedFilms();
const people = LENSES.flatMap((l) => [1, 3].map((rung) => ({ who: `${l} rung ${rung}`, path: poolFor(loadPath(l), rung) })));
const doing = new Set(["flip", "push", "pair", "quiz", "ask", "saying", "word", "ear", "echo", "talk", "region"]);

describe("Swipe", () => {
  it("a round opens with one to watch, has at least eight to do and ends on a line to use, for everyone, four rounds a day at most", () => {
    for (const { who, path } of people) {
      const pools = poolsOf(path, films), by = indexOf(pools);
      let log: FeedLog = EMPTY_FEED;
      for (let d = 100; d < 125; d++) {
        for (let r = 0; r < ROUNDS + 1; r++) log = deal(log, d, pools);
        const day = log.days[d];
        expect(day.rounds, who).toHaveLength(ROUNDS);
        expect(new Set(day.rounds.flat()).size, `${who} day ${d}: a card twice in a day`).toBe(ROUND * ROUNDS);
        for (const [i, round] of day.rounds.entries()) {
          const k = round.map((id) => by.get(id)!.kind);
          expect(k).toHaveLength(ROUND);
          expect(k.filter((x) => doing.has(x)), who).not.toHaveLength(0);
          expect(k.filter((x) => doing.has(x)).length, who).toBeGreaterThanOrEqual(i ? 7 : 8);
          expect(k[0]).toBe(i ? "film" : "clip");
          if (!i) expect(round[1]).toBe(round[0].replace("clip:", "ask:")); // the clip's own question
          expect(k[11]).toBe("line");
        }
      }
    }
  });
  it("nothing comes back until its kind has run out", () => {
    const pools = poolsOf(people[1].path, films);
    let log: FeedLog = EMPTY_FEED;
    const last = new Map<string, number>();
    for (let d = 0, n = 0; d < 60; d++) {
      log = deal(log, d, pools);
      for (const id of log.days[d].rounds[0]) {
        const pool = Object.values(pools).find((p) => p.some((c) => c.id === id))!;
        if (last.has(id)) expect(n - last.get(id)!, id).toBeGreaterThanOrEqual(Math.min(pool.length, 20));
        last.set(id, n++);
      }
    }
  });
  it("a missed card returns three days later, and leaves once it is right", () => {
    const pools = poolsOf(people[0].path, films);
    let log = deal(EMPTY_FEED, 10, pools);
    const id = log.days[10].rounds[0][2];
    log = mark(mark(log, 10, id, 0), 10, id, 1); // the first answer stands
    expect(log.days[10].marks[id]).toBe(0);
    for (let d = 11; d < 10 + BACK_AFTER; d++) { log = deal(log, d, pools); expect(log.days[d].rounds[0]).not.toContain(id); }
    log = deal(log, 10 + BACK_AFTER, pools);
    expect(log.days[13].rounds[0]).toContain(id);
    expect(mark(log, 13, id, 1).missed[id]).toBeUndefined();
  });
  it("progress only goes forward", () => {
    const pools = poolsOf(people[0].path, films);
    let log = reach(deal(EMPTY_FEED, 1, pools), 1, 5);
    log = reach(log, 1, 3);
    expect(cardsDone(log.days[1])).toBe(5);
    log = deal(reach(log, 1, 99), 1, pools);
    expect(cardsDone(log.days[1])).toBe(ROUND);
  });
  it("questions stand alone, every answer is there, and no place is a habit", () => {
    for (const { path } of people) {
      const cards = [...indexOf(poolsOf(path, films)).values()];
      const q = cards.filter((c): c is Card & { kind: "quiz" } => c.kind === "quiz" && !c.id.startsWith("move:"));
      for (const c of cards) if ("options" in c) { expect(c.options[c.ans], c.id).toBeTruthy(); expect(new Set(c.options.map((o) => o.text)).size).toBe(c.options.length); }
      for (const c of q) {
        const src = path.flatMap((p) => p.quiz).find((x) => `quiz:${x.id}` === c.id)!;
        if (src.kind !== "mcq") throw new Error("not a choice");
        expect(c.options[c.ans].text.toLowerCase()).toBe(src.options[src.answerIndex].toLowerCase());
      }
      const first = q.filter((c) => c.options.length === 2 && c.ans === 0).length / q.filter((c) => c.options.length === 2).length;
      if (q.filter((c) => c.options.length === 2).length > 12) {
        expect(first).toBeGreaterThan(0.25);
        expect(first).toBeLessThan(0.75);
      }
      const pairs = cards.filter((c): c is Card & { kind: "pair" } => c.kind === "pair");
      const lands = pairs.filter((c) => c.lands).length / pairs.length;
      expect(lands).toBeGreaterThan(0.35);
      expect(lands).toBeLessThan(0.7);
      expect(JSON.stringify(cards.filter((c) => c.kind !== "clip" && c.kind !== "film"))).not.toMatch(/\bvisas?\b|sponsorship|immigration|trade war/i);
    }
  });
  it("a private lesson never reaches the feed", () => {
    for (const l of LENSES) {
      const path = loadPath(l), shut = new Set(path.filter((p) => p.privateScreens).map((p) => p.id));
      for (const c of indexOf(poolsOf(path, films)).values()) if ("packId" in c && c.packId) expect(shut.has(c.packId), c.id).toBe(false);
    }
  });
  it("the pools are deep enough", () => {
    const sizes = people.map(({ who, path }) => { const p = poolsOf(path, films); return `${who}: ${indexOf(p).size} = ${Object.entries(p).map(([k, v]) => `${k} ${v.length}`).join(" ")} do ${DOING.reduce((n, k) => n + p[k].length, 0)}`; });
    if (process.env.SHOW) console.log(sizes.join("\n"));
    for (const { who, path } of people) for (const [k, v] of Object.entries(poolsOf(path, films))) if (k !== "founder") expect(v.length, `${who} ${k}`).toBeGreaterThanOrEqual(who.startsWith("US") ? 20 : 24);
  });

  it("a card says who is in the room, not that the partner is a program", () => {
    for (const lens of ["IN", "DE", "CN", "JP"] as const) for (const c of poolsOf(poolFor(loadPath(lens), 3), feedFilms()).act) if (c.kind === "talk") expect(c.c.scene).not.toMatch(/\bAI\b/);
  });
});

it("no film and cartoon share an id: each has its own link, clip and question", () => {
  expect(new Set(films.map((f) => f.id)).size).toBe(films.length);
});
