import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readNet, think } from "@/lib/coach/net";
import { GUIDE, SITUATIONS, SURE } from "@/lib/coach/guide";

const json = <T,>(f: string) => JSON.parse(readFileSync(f, "utf8")) as T;
const file = json<Parameters<typeof readNet>[0]>("public/ask/net.json"), bin = Uint8Array.from(readFileSync("public/ask/net.bin")).buffer, net = readNet(file, bin);
const HELD = json<Record<string, string>>("tools/ask/heldout.json");

describe("the coach's small net", () => {
  it("says on the phone what it said when it was trained", () => {
    for (const [q, want] of Object.entries(json<Record<string, string[]>>("tests/unit/net-same.json"))) expect(think(q, net).slice(0, 3).map((x) => x.id), q).toEqual(want);
  });
  it("understands sentences it never saw: 7 in 10 first, 8 in 10 in the first three; and when it is sure, it is mostly right", () => {
    const all = Object.entries(HELD).map(([q, w]) => ({ w: w.split("|"), got: think(q, net) })), sure = all.filter((x) => x.got[0].p >= SURE);
    expect(all.filter((x) => x.w.includes(x.got[0].id)).length / all.length).toBeGreaterThan(0.7);
    expect(all.filter((x) => x.got.slice(0, 3).some((g) => x.w.includes(g.id))).length / all.length).toBeGreaterThan(0.8);
    expect(sure.filter((x) => x.w.includes(x.got[0].id)).length / sure.length).toBeGreaterThan(0.8);
  });
  it("was never trained on the sentences it is tested with", () => {
    const seen = (readFileSync("tools/ask/phrases.txt", "utf8") + readFileSync("tools/ask/more.txt", "utf8")).split(/[|\n]/).map((x) => x.trim());
    for (const q of Object.keys(HELD)) expect(seen, q).not.toContain(q);
  });
  it("every answer it can give leads to a situation, and every situation can be heard", () => {
    const firsts = GUIDE.more.map((o) => o.refs[0]);
    for (const c of net.classes) expect(c.startsWith("s:") ? SITUATIONS.some((s) => `s:${s.at}` === c) : firsts.includes(c), c).toBe(true);
    expect(net.classes).toHaveLength(SITUATIONS.length);
  });
  it("is small, knows nothing for nonsense, and refuses files that don't belong together", () => {
    expect(bin.byteLength).toBeLessThan(500_000);
    expect(think("zzzz qqqq", net)).toEqual([]);
    expect(() => readNet(file, bin.slice(1))).toThrow();
  });
});
