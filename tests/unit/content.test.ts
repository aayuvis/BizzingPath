import { describe, it, expect, beforeAll } from "vitest";
import { convert, type ConvertResult } from "../../scripts/convert-docs";
import { parsePack, type PackInput } from "../../lib/content/parse-pack";
import { tokenize } from "../../lib/content/blocks";
import { LessonPack, LENSES, LEVELS, EXPECTED_TOTAL, expected } from "../../lib/content/schemas";

let r: ConvertResult;
beforeAll(() => {
  r = convert();
});
const pack = (id: string) => r.packs.find((p) => p.id === id)!;

describe("the whole corpus (BUILD.md §14 content)", () => {
  it("converts with zero errors", () => {
    expect(r.errors).toEqual([]);
  });

  it("has 330 packs: 64 per country, and the ground rules for the United States", () => {
    expect(r.packs).toHaveLength(EXPECTED_TOTAL);
    expect(EXPECTED_TOTAL).toBe(330);
    for (const lens of LENSES) {
      expect(r.packs.filter((p) => p.lens === lens)).toHaveLength(lens === "US" ? 10 : 64);
      for (const level of LEVELS)
        expect(r.packs.filter((p) => p.lens === lens && p.level === level), `${lens} ${level}`).toHaveLength(
          expected(lens, level),
        );
    }
  });

  it("every quiz item has exactly one correct answer", () => {
    for (const p of r.packs)
      for (const q of p.quiz) {
        expect(q.answerIndex, q.id).toBeGreaterThanOrEqual(0);
        expect(q.answerIndex, q.id).toBeLessThan(q.options.length);
        expect(q.options.join(" "), q.id).not.toMatch(/✓|\(Correct\)/);
      }
  });

  it("every pack has a role-play or a drill, never both", () => {
    for (const p of r.packs) expect(!!p.roleplay !== !!p.drill, p.id).toBe(true);
    const drills = r.packs.filter((p) => p.drill).map((p) => p.id).sort();
    expect(drills).toEqual(["DE-L0-0.7", "IN-L0-0.7", "KR-L0-0.7", "US-L0-0.7"]);
  });

  it("every pack passes its schema", () => {
    for (const p of r.packs) expect(LessonPack.safeParse(p).success, p.id).toBe(true);
  });

  it("is deterministic: two runs give byte-identical files", () => {
    const again = convert();
    expect([...again.files.keys()]).toEqual([...r.files.keys()]);
    for (const [k, v] of r.files) expect(again.files.get(k), k).toBe(v);
  });

  it("drops no text: the only unparsed blocks are listed in the report", () => {
    for (const p of r.packs) for (const u of p.unparsed) expect(r.report).toContain(u.text.split("\n")[0]);
  });
});

describe("India Level 0 (the original template)", () => {
  it("maps the four v1 packs to v2 numbers", () => {
    const v1 = r.packs.filter((p) => p.source.v1Number).map((p) => `${p.source.v1Number}→${p.itemId}`).sort();
    expect(v1).toEqual(["0.1→0.1", "0.2→0.5", "0.3→0.3", "0.4→0.9"]);
  });
  it("reads the v1 quiz format with its why", () => {
    const q = pack("IN-L0-0.1").quiz[0];
    expect(q.options).toHaveLength(4);
    expect(q.options[q.answerIndex]).toMatch(/^Post a short note/);
    expect(q.why).toMatch(/^Visibility at the time/);
  });
  it("allows IN 0.9 without Back home vs here", () => {
    expect(pack("IN-L0-0.9").compare).toBeNull();
  });
  it("records gaps instead of filling them", () => {
    expect(pack("IN-L0-0.9").gaps.join()).toMatch(/phrases/);
    expect(pack("IN-L0-0.10").gaps.join()).toMatch(/beforeAfter/);
  });
});

describe("flags", () => {
  const kinds = (id: string) => pack(id).flags.map((f) => f.kind);
  it("carries the sweep's flags", () => {
    expect(kinds("KR-L4-4.11")).toContain("sensitive_story");
    for (const lens of ["IN", "CN", "DE", "KR"]) expect(kinds(`${lens}-L1-1.12`)).toContain("cosmetic");
    for (const lens of LENSES.filter((l) => l !== "US")) {
      for (const item of ["2.5", "2.8", "2.9"]) expect(kinds(`${lens}-L2-${item}`)).toContain("legal_review");
      expect(kinds(`${lens}-L3-3.10`)).toContain("legal_review");
      for (const item of ["4.9", "4.12"]) expect(kinds(`${lens}-L4-${item}`)).toContain("legal_review");
      for (const item of ["3.4", "3.5", "3.6"]) expect(kinds(`${lens}-L3-${item}`)).toContain("kings_playbook_check");
      expect(kinds(`${lens}-L4-4.4`)).toContain("kings_playbook_check");
    }
  });
  it("finds legal text anywhere (at-will in a Level 0 pack)", () => {
    expect(kinds("IN-L0-0.1")).toContain("legal_review");
  });
});

// ── Break it: a validator that has never failed has not been shown to work.
const fixture = (quiz: string): PackInput => ({
  file: "fixture.md",
  lens: "DE",
  level: "L1",
  itemId: "1.4",
  v1Number: null,
  title: "Fixture",
  heading: "Lesson 1.4: Fixture",
  headingLine: 1,
  lines: `
### Meta

| Field | Value |
|---|---|
| Habit | 1.4 Fixture |

### Hook

> A quote.

Prompt: *A question?* Buttons: A / B

### Lesson cards

**Card 1: One.** Body one.

**Card 2: Two.** Body two.

- What to do: act.

**Card 3: Three.** Body three.

### Phrase bank

- “One.”

- “Two.” (a note)

- “Three.”

### Before and after

1.  Before: x. After: y.

### Story: A story

Body.

**Lesson:** a lesson.

### Quiz

${quiz}

2.  Q2? (a) x (b) y ✓

3.  True or false: z. (False ✓)

### Role-play

- **Scene:** s.

- **Goal:** g.

- **Persona:** p.

| Score area | What good looks like |
|---|---|
| Bridge | Shared goal |

### Daily drills

1.  d.

### This week’s assignment

Do it.

### Checkpoint

Self-rating: How did it go? Proof: one log.
`.split("\n"),
});

describe("the parser refuses bad quizzes", () => {
  it("accepts the fixture", () => {
    const res = parsePack(fixture("1.  Q1? (a) x ✓ (b) y"));
    expect(res.errors).toEqual([]);
    expect(res.pack.cards[1].whatToDo).toBe("act.");
    expect(res.pack.phrases[1]).toEqual({ text: "Two.", note: "a note" });
    expect(res.pack.quiz[2]).toMatchObject({ kind: "truefalse", answerIndex: 1 });
  });
  it("fails an item with two correct answers", () => {
    expect(parsePack(fixture("1.  Q1? (a) x ✓ (b) y ✓")).errors.join()).toMatch(/2 correct answers/);
  });
  it("fails an item with no correct answer", () => {
    expect(parsePack(fixture("1.  Q1? (a) x (b) y")).errors.join()).toMatch(/0 correct answers/);
  });
  it("keeps what it cannot place", () => {
    const res = parsePack(fixture("1.  Q1? (a) x ✓ (b) y\n\nA stray paragraph."));
    expect(res.pack.unparsed.map((u) => u.text)).toContain("A stray paragraph.");
  });
});

describe("tokenizer", () => {
  it("splits tables, quotes, lists and paragraphs", () => {
    const b = tokenize(["> q", "", "| a | b |", "|---|---|", "| 1 | 2 |", "", "- x", "", "- y", "", "para \\$5"]);
    expect(b.map((x) => x.type)).toEqual(["quote", "table", "list", "para"]);
    expect(b[3]).toMatchObject({ text: "para $5" });
  });
});

describe("the United States", () => {
  const usPacks = () => r.packs.filter((p) => p.lens === "US");
  it("compares what you're told with what works, and never sends anyone back home", () => {
    for (const p of usPacks()) {
      expect(p.compare?.kind, p.id).toBe("told");
      expect(JSON.stringify({ ...p, source: 0 }), p.id).not.toMatch(/back home|in the US\b|Americans? (like|expect|find)|\bvisa|immigra/i);
      expect(p.phrases).toHaveLength(6);
      expect(p.unparsed).toEqual([]);
    }
  });
  it("the right answer has no favourite place and is not always the longest", () => {
    const q = usPacks().flatMap((p) => p.quiz);
    const at = [0, 1, 2].map((i) => q.filter((x) => x.answerIndex === i).length / q.length);
    expect(Math.max(...at)).toBeLessThan(0.5);
    expect(q.filter((x) => x.options.every((o, i) => i === x.answerIndex || o.length < x.options[x.answerIndex].length)).length / q.length).toBeLessThan(0.6);
  });
});

describe("Levels 3 and 4 (§2, R2)", () => {
  it("nothing waiting for the lawyer is on a path; everything else is", async () => {
    const { loadPath } = await import("../../lib/content/load");
    const { SIGNED_OFF } = await import("../../lib/content/signoff");
    for (const lens of ["IN", "CN", "DE", "JP", "KR"] as const) {
      const path = loadPath(lens);
      const top = path.filter((p) => p.level === "L3" || p.level === "L4");
      expect(top.filter((p) => p.flags.some((f) => f.kind === "legal_review") && !SIGNED_OFF[p.id]).map((p) => p.id)).toEqual([]);
      expect(top.length).toBeGreaterThanOrEqual(17);
      if (!Object.keys(SIGNED_OFF).length) expect(path.some((p) => ["3.10", "4.9", "4.12"].includes(p.itemId))).toBe(false);
    }
  });
});
