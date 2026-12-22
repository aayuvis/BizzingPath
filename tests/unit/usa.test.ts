import { describe, expect, it } from "vitest";
import { BASICS, REGIONS, SOURCES } from "../../lib/usa";
import map from "../../lib/usa-map.json";

describe("Understand the US", () => {
  it("every region has a shape, and every shape a region", () => {
    expect(Object.keys(map.regions).sort()).toEqual(REGIONS.map((r) => r.id).sort());
  });
  it("every region says what to expect, avoid and do, and names its cities on the map", () => {
    for (const r of REGIONS) {
      for (const k of ["expect", "avoid", "fitIn"] as const) expect(r[k].length, `${r.id} ${k}`).toBeGreaterThanOrEqual(3);
      expect(r.cities.length, r.id).toBeGreaterThan(0);
      for (const [c, x, y] of r.cities) expect(x > 0 && x < 975 && y > 0 && y < 610, c).toBe(true);
    }
  });
  it("describes places, never the people as a type", () => {
    expect(JSON.stringify([REGIONS, BASICS])).not.toMatch(/they(’|')re all|are all |are lazy|always lie|typical (southerner|new yorker|californian)/i);
  });
  it("sources are secure links", () => SOURCES.forEach((s) => expect(s.url).toMatch(/^https:/)));
});
