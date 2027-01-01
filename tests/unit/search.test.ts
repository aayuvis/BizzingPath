import { describe, expect, it } from "vitest";
import { LENSES } from "../../lib/content/schemas";
import { LISTED, sessionOf } from "../../lib/library";
import { LAWS_REF, search, stem, TOPIC_REFS } from "../../lib/search";
import { searchIndex } from "../../lib/search-index";
import TOPICS from "../../data/library/topics.json";

const index = searchIndex(), refs = (q: string) => search(q, "US", index).map((s) => s.ref);

describe("search", () => {
  it("finds leadership: the long course first, then the lessons that teach it, whatever they are called", () => {
    const l = refs("leadership");
    expect(l[0]).toBe(LAWS_REF);
    for (const r of ["3.9", "3.8", "v:delegate-the-outcome", "v:who-gets-to-lead"]) expect(l).toContain(r);
    expect(refs("leader")).toEqual(l);
  });
  it("puts up with half a word, a slip of the finger, accents, capitals and whole questions", () => {
    expect(refs("leadersh")[0]).toBe(LAWS_REF);
    expect(refs("leadershp")[0]).toBe(LAWS_REF);
    expect(refs("RESUME")).toContain("v:same-resume-twice");
    expect(refs("résumé")).toEqual(refs("resume"));
    expect(refs("how do I ask for a raise").slice(0, 4)).toContain("2.5");
    expect(refs("promoted")[0]).toBe("p:promoted");
  });
  it("finds what someone would type, by what the thing is about", () => {
    for (const [q, r] of Object.entries({ salary: "2.5", layoff: "H8", burnout: "v:maintain-stamina", "public speaking": "4.1", networking: "2.6", feedback: "v:feedback-sixty-seconds", email: "0.9", delegate: "3.9", accent: "p:pronounce", women: "p:moved" })) expect(refs(q), q).toContain(r);
  });
  it("every topic finds at least three things, before the index arrives too", () => {
    for (const q of Object.keys(TOPICS)) { expect(refs(q).length, q).toBeGreaterThanOrEqual(3); expect(search(q, "US").length, q).toBeGreaterThan(0); }
  });
  it("finds nothing for nothing, and for what we have nothing on", () => {
    for (const q of ["  ", "", "zzzz", "qwerty"]) expect(refs(q), q).toEqual([]);
  });
  it("covers everything in the Library, and every named thing exists and opens", () => {
    for (const r of Object.keys(LISTED)) expect(index[r]?.[0], r).toBeTruthy();
    for (const r of TOPIC_REFS) for (const l of LENSES) expect(sessionOf(r, l)?.href, r).toBeTruthy();
    for (const [r, x] of Object.entries(LISTED)) expect(refs(x.by?.US ?? x.t), x.t).toContain(r);
  });
  it("words of one family meet", () => {
    for (const [a, b] of [["leadership", "leading"], ["delegate", "delegation"], ["negotiate", "negotiation"], ["meetings", "meeting"], ["promoted", "promotion"], ["interviews", "interview"]]) expect(stem(a), a).toBe(stem(b));
  });
});
