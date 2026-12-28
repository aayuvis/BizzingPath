import { describe, expect, it } from "vitest";
import { ASKS, compare, leans, nextAsk, page, STYLE, STYLE_STEPS } from "@/lib/style";
import { NO_STYLE, stepDone } from "@/lib/style-log";

const all = (v: 0 | 1) => Object.fromEntries(ASKS.map((q) => [q.id, v]));
describe("your work style", () => {
  it("asks twenty, each once, never the same thing twice running", () => {
    expect(new Set(ASKS.map((q) => q.id)).size).toBe(20);
    const of = (id: string) => STYLE.scales.find((s) => s.asks.some((q) => q.id === id))!.id;
    ASKS.slice(1).forEach((q, i) => expect(of(q.id)).not.toBe(of(ASKS[i].id)));
    expect(nextAsk({})).toBe(0);
    expect(nextAsk(all(1))).toBe(-1);
  });
  it("leans to the side tapped more, and says when it's close", () => {
    expect(leans(all(0)).map((l) => l.side)).toEqual(["a", "a", "a", "a"]);
    expect(leans(all(1)).every((l) => l.side === "b" && !l.close)).toBe(true);
    const a = { ...all(0), say1: 1, say2: 1 } as Record<string, 0 | 1>;
    expect(leans(a)[0]).toMatchObject({ n: 2, side: "a", close: true });
  });
  it("puts what differs first, and the page is four lines", () => {
    expect(compare(leans(all(1)), { say: "b", decide: "a", first: "b", plan: "b" })[0]).toMatchObject({ same: false, them: "a" });
    expect(page(leans(all(1))).split("\n\n")).toHaveLength(5);
  });
  it("never calls a side the good one, or itself a test for hiring", () => {
    const words = JSON.stringify([STYLE.scales, STYLE.read, STYLE_STEPS]);
    expect(words).not.toMatch(/\b(MBTI|DISC|introvert|extrovert|personality|good side|bad side)\b/i);
  });
  it("remembers a step once", () => expect(stepDone(stepDone(NO_STYLE, "you"), "you").done).toEqual(["you"]));
});
