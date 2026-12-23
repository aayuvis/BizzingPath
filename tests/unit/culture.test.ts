import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { choices, CULTURE, cultureClips, mix } from "../../lib/culture";
import { clipId } from "../../lib/speech/clips";
import { deal, EMPTY_FEED, indexOf, mark, REF, refPools, ROUND } from "../../lib/feed";

describe("Get the reference", () => {
  it("each saying is listed once, has three different meanings, and the right one has no habit", () => {
    const all = CULTURE.sayings;
    expect(new Set(all.map((s) => s.id)).size).toBe(all.length);
    const at = [0, 0, 0];
    for (const s of all) { const c = choices(s); expect(c.options[c.ans]).toBe(s.means); expect(new Set(c.options).size, s.say).toBe(3); at[c.ans]++; }
    for (const n of at) expect(n / all.length).toBeGreaterThan(0.2);
    expect(all.length % 13).not.toBe(0); // the screen steps through by thirteen: every one comes round
  });
  it("a sport only names sayings that are explained, and has its photograph", () => {
    for (const x of CULTURE.sports) {
      for (const w of x.work) expect(CULTURE.sayings.some((s) => s.say === w), w).toBe(true);
      expect(existsSync(`public/art/culture-${x.id}.webp`)).toBe(true);
    }
  });
  it("every reference and question has three different answers, and its group has a photograph", () => {
    for (const g of CULTURE.pop) {
      expect(existsSync(`public/art/culture-${g.photo}.webp`), g.photo).toBe(true);
      for (const x of g.items) expect(new Set([x.short, ...x.wrong]).size, x.ref).toBe(3);
    }
    for (const q of [...CULTURE.quiz, ...CULTURE.finish]) { const m = mix(q.q, q.right, q.wrong); expect(m.options[m.ans]).toBe(q.right); expect(new Set(m.options).size, q.q).toBe(3); }
    for (const q of CULTURE.quiz) expect(CULTURE.sports.some((s) => s.id === q.sport)).toBe(true);
    for (const s of CULTURE.sports) expect(CULTURE.quiz.some((q) => q.sport === s.id), s.id).toBe(true);
  });
  it("its own cards: over 350, each once, dealt in twelves without a last round, the same thing never twice in one, misses back after three days", () => {
    const pools = refPools(), index = indexOf(pools), all = Object.values(pools).flat();
    expect(all.length).toBeGreaterThan(350);
    expect(index.size).toBe(all.length);
    let log = EMPTY_FEED;
    for (let i = 0; i < 8; i++) log = deal(log, 1, pools, REF);
    const rounds = log.days[1].rounds;
    expect(rounds.length).toBe(8);
    expect(new Set(rounds.flat()).size).toBe(8 * ROUND);
    for (const r of rounds) { expect(r.length).toBe(ROUND); expect(new Set(r.map((id) => id.slice(id.indexOf(":") + 1))).size).toBe(ROUND); expect(new Set(r.map((id) => index.get(id)!.kind)).size).toBeGreaterThanOrEqual(4); }
    log = mark(log, 1, rounds[0][0], 0);
    expect(deal(log, 4, pools, REF).days[4].rounds[0]).toContain(rounds[0][0]);
    // pushing the same way every time must not win; and no advice is "say nothing" on an "ask it" card
    expect(pools.push.filter((c) => c.kind === "push" && c.right).length * 2).toBe(pools.push.length);
    const asks = pools.avoid.filter((c) => c.kind === "push" && c.right);
    expect(asks.length / pools.avoid.length).toBeGreaterThan(0.25);
    for (const c of all) if ("photo" in c && c.photo) expect(existsSync(`public/art/${c.photo.startsWith("scene-") ? "" : "culture-"}${c.photo}.webp`), c.photo).toBe(true);
  });
  it("every line it reads aloud is recorded in an American voice", () => {
    expect(cultureClips().filter((c) => !existsSync(`public/audio/${clipId(c.text, c.voice)}.mp3`)).map((c) => c.text)).toEqual([]);
  });
});
