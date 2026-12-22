import { describe, expect, it } from "vitest";
import { BASICS, REGIONS, SOURCES } from "../../lib/usa";
import { INDUSTRIES, MOMENTS, MORE_CITIES, WORK, YEAR } from "../../lib/usa-work";
import map from "../../lib/usa-map.json";

describe("Understand the US", () => {
  it("every region has a shape, and every shape a region", () => {
    expect(Object.keys(map.regions).sort()).toEqual(REGIONS.map((r) => r.id).sort());
  });
  it("every region says what to expect, avoid and do, and names its cities on the map", () => {
    for (const r of REGIONS) {
      for (const k of ["expect", "avoid", "fitIn"] as const) expect(r[k].length, `${r.id} ${k}`).toBeGreaterThanOrEqual(3);
      expect(r.cities.length, r.id).toBeGreaterThan(0);
      for (const [c, x, y] of [...r.cities, ...MORE_CITIES[r.id]]) expect(x > 0 && x < 975 && y > 0 && y < 610, c).toBe(true);
    }
  });
  it("describes places, never the people as a type", () => {
    expect(JSON.stringify([REGIONS, BASICS, WORK, MORE_CITIES, MOMENTS, YEAR, INDUSTRIES])).not.toMatch(/they(’|')re all|are all |are lazy|always lie|typical (southerner|new yorker|californian)/i);
  });
  it("the deeper half covers every region, month and moment", () => {
    const ids = REGIONS.map((r) => r.id).sort();
    expect(Object.keys(WORK).sort()).toEqual(ids);
    expect(Object.keys(MORE_CITIES).sort()).toEqual(ids);
    expect(YEAR).toHaveLength(12);
    for (const m of MOMENTS) { expect(m.lines).toHaveLength(5); m.lines.forEach(([r]) => expect(ids).toContain(r)); }
    const names = REGIONS.flatMap((r) => [...r.cities, ...MORE_CITIES[r.id]]).map(([c]) => c);
    expect(new Set(names).size).toBe(names.length);
    expect(new Set(BASICS.map((b) => b.title)).size).toBe(BASICS.length);
  });
  it("sources are secure links", () => SOURCES.forEach((s) => expect(s.url).toMatch(/^https:/)));
});
