import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadPath } from "../../lib/content/load";
import { LENSES } from "../../lib/content/schemas";
import { poolFor } from "../../lib/daily";
import { deal, deckPools, DECKS, EMPTY_FEED, indexOf, ROUND, type DeckId } from "../../lib/feed";
import { feedFilms } from "../../lib/films";
import { ROOMS } from "../../lib/rehearsals";
import { SPEAK, speakClips, wrongFor } from "../../lib/speak";
import { clipId } from "../../lib/speech/clips";

describe("Speak and Coach", () => {
  it("says each thing once, with three different answers, and never calls anybody wrong", () => {
    const all = [...SPEAK.swaps, ...SPEAK.fast, ...SPEAK.numbers];
    expect(new Set(all.map((x) => x.id)).size).toBe(all.length);
    for (const x of SPEAK.fast) expect(new Set([x.means, ...wrongFor(x)]).size, x.say).toBe(3);
    for (const x of SPEAK.numbers) expect(new Set([x.say, ...x.wrong]).size, x.write).toBe(3);
    for (const x of SPEAK.swaps) expect(x.home, x.home).not.toBe(x.here);
    expect(SPEAK.swaps.map((x) => x.why).join(" ")).not.toMatch(/\b(wrong|incorrect|mistake|bad English|foreign)\b/i);
  });
  it("every line it reads aloud is recorded", () => {
    expect(speakClips().filter((c) => !existsSync(`public/audio/${clipId(c.text, c.voice)}.mp3`)).map((c) => c.text)).toEqual([]);
  });
  it("every rehearsal is in exactly one room", () => {
    const items = ROOMS.flatMap((r) => r.items);
    expect(new Set(items).size).toBe(items.length);
    const have = new Set(LENSES.flatMap((l) => loadPath(l).filter((p) => p.roleplay).map((p) => p.itemId)));
    expect([...have].filter((i) => !items.includes(i))).toEqual([]);
    expect(items.filter((i) => !have.has(i))).toEqual([]);
  });
  it.each(Object.keys(DECKS) as DeckId[])("the %s cards deal four rounds for every country, a card once each", (id) => {
    const films = id === "watch" ? feedFilms() : [];
    for (const l of LENSES) {
      const pools = deckPools(id, id === "coach" ? poolFor(loadPath(l), 2) : [], films), index = indexOf(pools);
      let log = EMPTY_FEED;
      for (let i = 0; i < 4; i++) log = deal(log, 1, pools, DECKS[id].plan);
      const rounds = log.days[1].rounds;
      expect(rounds.flat().every((c) => index.has(c)), l).toBe(true);
      expect(new Set(rounds.flat()).size, l).toBe(4 * ROUND);
    }
  });
});
