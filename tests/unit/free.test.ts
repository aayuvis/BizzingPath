import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MOMENTS } from "@/lib/coach/moments";
import { answers, cents, Guide, lessons, openItems, videos } from "@/lib/free";
import { iso, short } from "@/lib/ld";
import { PROGRAMS } from "@/lib/library";
import { due, WAIT } from "@/lib/members/pitch";
import { isFree } from "@/lib/members/client";
import { pageOf, sourceOf } from "@/lib/usage";

describe("the pages anyone can read", () => {
  it("answer every lesson someone can open, once, in plain words", () => {
    expect(Object.keys(answers()).sort()).toEqual([...openItems()].sort());
    const all = lessons();
    expect(new Set(all.map((l) => l.slug)).size).toBe(all.length);
    for (const l of all) {
      expect(l.a.split(/\s+/).length, l.item).toBeLessThanOrEqual(75);
      expect(`${l.q} ${l.a}`, l.item).not.toMatch(/—|\blaw \d|\bwrong\b.*\bculture/i);
      expect(l.countries.length, l.item).toBeGreaterThanOrEqual(5);
      for (const c of l.countries) expect(c.text.length, `${l.item} ${c.lens}`).toBeGreaterThan(20);
      expect(existsSync(`public${l.img}`), l.img).toBe(true);
    }
  });
  it("carry every video with its words, a real date and a picture", () => {
    for (const v of videos()) {
      expect(v.date, v.id).toMatch(/^202\d-\d\d-\d\d$/);
      expect(v.words.length, v.id).toBeGreaterThan(3);
      for (const w of v.words) expect(w.text.trim(), v.id).not.toBe("");
      expect(existsSync(`public${v.img}`), v.img).toBe(true);
      if (v.file) { expect(existsSync(`public${v.file}`), v.file).toBe(true); expect(v.fileSecs, v.id).toBeGreaterThan(5); } else expect(existsSync(`public${v.sound}`), v.id).toBe(true);
    }
  });
  it("say only what the app has on the front page", () => {
    const home = readFileSync("app/page.tsx", "utf8");
    expect(home).toContain(`${PROGRAMS.length} courses`);
    expect(home).toContain(`${MOMENTS.length} hard talks`);
    expect(videos().length).toBeGreaterThan(150);
    expect(cents()).toEqual({ monthly: expect.any(Number), yearly: expect.any(Number) });
    expect(cents().yearly).toBeGreaterThan(cents().monthly);
  });
  it("have guides that point at real lessons, videos and pictures", () => {
    const ids = videos().map((v) => v.id);
    for (const f of existsSync("data/guides") ? readdirSync("data/guides") : []) {
      const g = Guide.parse(JSON.parse(readFileSync(`data/guides/${f}`, "utf8")));
      for (const i of g.lessons) expect(answers(), f).toHaveProperty([i]);
      for (const v of g.videos) expect(ids, f).toContain(v);
      expect(existsSync(`public${g.img}`), f).toBe(true);
      expect(JSON.stringify(g), f).not.toMatch(/—|\blaw \d/i);
    }
  });
  it("are open to everyone, and nothing covers them", () => {
    for (const path of ["/lessons/mentor-vs-sponsor/", "/videos/up-ahn/", "/guides/x/", "/speak/", "/"]) {
      expect(isFree(path, {}), path).toBe(true);
      expect(due({ path, secs: WAIT + 5, here: 5, shown: null, member: false, busy: false, now: 1e12 }), path).toBe(false);
    }
  });
  it("tell the AI apps apart, without a word about who came", () => {
    for (const [from, name] of [["https://chatgpt.com/", "chatgpt"], ["https://claude.ai/", "claude"], ["https://gemini.google.com/app", "gemini"], ["https://www.google.com/", "google"], ["https://www.perplexity.ai/", "perplexity"], ["https://copilot.microsoft.com/", "copilot"], ["https://www.bing.com/", "search"]]) expect(sourceOf(from, "uprootersclub.com", null), from).toBe(name);
    expect(sourceOf("", "uprootersclub.com", "chatgpt.com")).toBe("chatgpt");
    expect(pageOf("/")).toEqual([["page", "home"]]);
    expect(pageOf("/lessons/mentor-vs-sponsor/")).toEqual([["page", "lessons"], ["open", "read:mentor-vs-sponsor"]]);
  });
  it("cut and time things properly", () => {
    expect(iso(70.5)).toBe("PT1M11S");
    expect(iso(60)).toBe("PT1M");
    expect(iso(35)).toBe("PT35S");
    expect(short("One short line.")).toBe("One short line.");
    expect(short(`${"word ".repeat(60)}`).length).toBeLessThanOrEqual(156);
  });
});
