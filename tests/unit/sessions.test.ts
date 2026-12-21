import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { compose, capacity, MOMENTS } from "../../lib/sessions/compose";
import { LessonPack, type LessonPack as Pack } from "../../lib/content/schemas";

const index: { id: string; lens: string; level: string }[] = JSON.parse(readFileSync("content/index.json", "utf8"));
const load = (id: string, lens: string, level: string): Pack =>
  LessonPack.parse(JSON.parse(readFileSync(`content/packs/${lens}/${level}/${id}.json`, "utf8")));
const pathFor = (lens: string) => index.filter((p) => p.lens === lens && p.level !== "AD").map((p) => load(p.id, p.lens, p.level));

const IN = pathFor("IN");
const at = (i: number) => ({ packId: IN[i].id, cardsDone: 0, quizDone: 0 });

describe("moments → sessions", () => {
  it("every moment composes for every pack on every lens", () => {
    for (const lens of ["IN", "CN", "DE", "JP", "KR"]) {
      const path = pathFor(lens);
      path.forEach((p) => {
        for (const m of MOMENTS) {
          const s = compose(m, path, { packId: p.id, cardsDone: 0, quizDone: 0 });
          expect(s.units.length, `${lens} ${p.id} ${m}`).toBeGreaterThan(0);
        }
      });
    }
  });

  it("fits the time it promises", () => {
    for (let i = 0; i < IN.length; i++) {
      expect(compose("two", IN, at(i)).seconds).toBeLessThanOrEqual(150);
      expect(compose("coffee", IN, at(i)).seconds).toBeLessThanOrEqual(6 * 60);
      expect(compose("evening", IN, at(i)).seconds).toBeLessThanOrEqual(8 * 60);
    }
    const drive = compose("drive", IN, at(0));
    expect(drive.seconds).toBeGreaterThanOrEqual(15 * 60);
    expect(drive.seconds).toBeLessThanOrEqual(35 * 60);
  });

  it("a drive is hands-free: no quiz, no role-play, whole packs in Path order", () => {
    const s = compose("drive", IN, at(3));
    expect(s.units.some((u) => u.kind === "quiz" || u.kind === "roleplay")).toBe(false);
    expect(s.packIds[0]).toBe(IN[3].id);
    expect(s.packIds).toEqual(IN.slice(3, 3 + s.packIds.length).map((p) => p.id));
  });

  it("a coffee break picks up where you left off", () => {
    const s = compose("coffee", IN, { packId: IN[0].id, cardsDone: 3, quizDone: 2 });
    expect(s.units.filter((u) => u.kind === "card").map((u) => ("index" in u ? u.index : -1))[0]).toBe(3);
    expect(s.units.filter((u) => u.kind === "quiz").map((u) => ("index" in u ? u.index : -1))[0]).toBe(2);
  });

  it("a lens holds months of sessions before anything repeats", () => {
    expect(capacity("coffee", IN)).toBeGreaterThanOrEqual(90);
    expect(capacity("two", IN)).toBeGreaterThanOrEqual(250);
    expect(capacity("drive", IN)).toBeGreaterThanOrEqual(10);
  });
});

import { advance, driveQueue, resolvePosition } from "../../lib/sessions/advance";
import { buildScript, scriptSeconds } from "../../lib/sessions/drive";
import { chunk } from "../../lib/speech/device";

describe("advancing along the path", () => {
  it("coffee breaks walk a pack card by card, then move to the next pack", () => {
    let pos = at(0);
    for (let k = 0; k < 40 && pos.packId === IN[0].id; k++) pos = advance(compose("coffee", IN, pos), IN, pos);
    expect(pos.packId).toBe(IN[1].id);
    expect(pos.cardsDone).toBe(0);
  });

  it("a commute finishes its pack; a drive leaves your place alone and plays what you have not heard", () => {
    expect(advance(compose("commute", IN, at(2)), IN, at(2)).packId).toBe(IN[3].id);
    const d = compose("drive", IN, at(0));
    expect(advance(d, IN, at(0))).toEqual(at(0));
    expect(driveQueue(IN, at(0), d.packIds)[0].id).toBe(IN[d.packIds.length].id);
    expect(driveQueue(IN, at(3), IN.map((p) => p.id))[0].id).toBe(IN[3].id);
  });

  it("an evening rehearsal does not move you; the path's end holds", () => {
    expect(advance(compose("evening", IN, at(4)), IN, at(4))).toEqual(at(4));
    const last = at(IN.length - 1);
    expect(advance(compose("commute", IN, last), IN, last).packId).toBe(IN[IN.length - 1].id);
  });

  it("a stale or forged position falls back safely", () => {
    expect(resolvePosition(IN, { packId: "XX-L9-9.9" })).toEqual(at(0));
    expect(resolvePosition(IN, "garbage")).toEqual(at(0));
    expect(resolvePosition(IN, { packId: IN[3].id, cardsDone: 999, quizDone: -4 })).toEqual({ packId: IN[3].id, cardsDone: IN[3].cards.length, quizDone: 0 });
  });
});

describe("drive script", () => {
  const s = compose("drive", IN, at(0));
  const packs = Object.fromEntries(IN.map((p) => [p.id, p]));
  const lines = buildScript(s, packs);

  it("only reads the packs' own words, plus a few fixed connecting lines", () => {
    const CHROME = /^(What to do: |Phrases to use\. Say each one after me\.$)/;
    const corpus = s.packIds.map((id) => JSON.stringify(packs[id])).join(" ").replace(/\\[*_]|\*|\\n/g, "").replace(/\s+/g, " ");
    for (const l of lines) {
      const t = l.text.replace(CHROME, "");
      if (!t) continue;
      // A card is one recording (title, body, bullets): every sentence of it must be the lesson's.
      for (const x of t.match(/[^.!?]+/g) ?? []) {
        const probe = x.replace(/^[\s”’")]+/, "").slice(0, 40).trim();
        expect(corpus.toLowerCase().includes(probe.toLowerCase()), `not in source: ${probe}`).toBe(true);
      }
    }
  });

  it("cuts long passages under the voice limit and keeps every sentence", () => {
    const long = Array.from({ length: 12 }, (_, i) => `Sentence number ${i} is here and it runs on a bit.`).join(" ");
    const parts = chunk(long);
    expect(parts.length).toBeGreaterThan(1);
    parts.forEach((p) => expect(p.length).toBeLessThanOrEqual(220));
    expect(parts.join(" ")).toBe(long);
  });

  it("gives every repeat time to say it, and lasts a real drive", () => {
    lines.filter((l) => l.kind === "repeat").forEach((l) => expect(l.pause).toBeGreaterThanOrEqual(1800));
    expect(scriptSeconds(lines)).toBeGreaterThan(12 * 60);
    expect(new Set(lines.map((l) => l.section)).size).toBeGreaterThan(10);
  });
});
