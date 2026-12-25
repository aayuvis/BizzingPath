import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FOUNDERS, NOTES } from "../../lib/founders";
import { journeyById } from "../../lib/journeys";
import { toolById } from "../../lib/tools";

const items = JSON.parse(readFileSync("content/framework.json", "utf8")).items.map((i: { id: string }) => i.id);

describe("founders' notes", () => {
  it("each leads somewhere real", () => {
    expect(new Set(NOTES.map((n) => n.id)).size).toBe(NOTES.length);
    for (const n of NOTES) {
      expect(!!n.item !== !!n.href, n.id).toBe(true);
      if (n.item) expect(items, n.id).toContain(n.item);
      if (n.href) expect(existsSync(`app/(app)${n.href.to}/page.tsx`) || existsSync(`app${n.href.to}/page.tsx`) || !!toolById(n.href.to.replace("/tools/", "")) || !!journeyById(n.href.to.replace("/journeys/", "")), n.id).toBe(true);
    }
  });
  it("never names an employer, a colleague's job or an HR matter: this is public", () => {
    expect(JSON.stringify(FOUNDERS)).not.toMatch(/bosch|bromic|thermador|call cent|\bCEO\b|brand director|\bHR\b|escalat|my wife|vishnoi/i);
  });
});
