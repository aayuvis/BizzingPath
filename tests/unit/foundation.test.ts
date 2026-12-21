import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { color, pillar } from "../../lib/design/tokens";
import { flags, levelLive } from "../../lib/flags";

const css = readFileSync("app/globals.css", "utf8");
const sql = readFileSync("supabase/migrations/0001_init.sql", "utf8");

describe("design tokens", () => {
  it("globals.css mirrors tokens.ts, light and dark", () => {
    const kebab = (k: string) => k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    const root = css.slice(0, css.indexOf("@media"));
    const dark = css.slice(css.indexOf(':root[data-theme="dark"]'));
    for (const [k, v] of Object.entries(color.light)) expect(root, k).toContain(`--${kebab(k)}: ${v};`);
    for (const [k, v] of Object.entries(color.dark)) expect(dark, k).toContain(`--${kebab(k)}: ${v};`);
    for (const [k, v] of Object.entries(pillar)) expect(root, k).toContain(`--pillar-${k.toLowerCase()}: ${v};`);
  });

  // WCAG AA (4.5:1) for body text and for the accent used on buttons and links.
  const lum = (hex: string) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const ratio = (a: string, b: string) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  it("meets AA contrast in both modes", () => {
    for (const m of [color.light, color.dark]) {
      for (const bg of [m.bg, m.surface, m.surfaceMuted]) {
        expect(ratio(m.ink, bg)).toBeGreaterThanOrEqual(4.5);
        expect(ratio(m.inkMuted, bg)).toBeGreaterThanOrEqual(4.5);
        expect(ratio(m.accent, bg)).toBeGreaterThanOrEqual(4.5);
      }
      expect(ratio(m.accentInk, m.accent)).toBeGreaterThanOrEqual(4.5);
    }
    for (const p of Object.values(pillar)) expect(ratio("#FFFFFF", p)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("feature flags (§2)", () => {
  it("R1 is the expat door, five lenses, levels 0–2", () => {
    const f = flags("");
    for (const l of ["IN", "CN", "DE", "JP", "KR"]) expect(f.has(`lens.${l}`)).toBe(true);
    expect(["L0", "L1", "L2"].every((l) => levelLive(l, ""))).toBe(true);
    expect(["L3", "L4", "AD"].some((l) => levelLive(l, ""))).toBe(false);
  });
  it("overrides turn things on and off", () => {
    expect(levelLive("L3", "level.3")).toBe(true);
    expect(levelLive("AD", "door.american")).toBe(true);
    expect(flags("-voice").has("voice")).toBe(false);
  });
});

describe("privacy by schema (§9)", () => {
  it("no table has a column for visa, immigration, religion, caste, health, orientation, family plans or age", () => {
    const columns = sql
      .split("\n")
      .filter((l) => /^\s{2}[a-z_0-9]+\s+[a-z]/.test(l))
      .map((l) => l.trim().split(/\s+/)[0]);
    expect(columns.length).toBeGreaterThan(50);
    for (const c of columns)
      expect(c, c).not.toMatch(/visa|immigra|religio|caste|health|orientation|sexual|family|pregnan|birth|dob|\bage\b|^age_/);
  });
  it("turns on RLS for every table it creates", () => {
    const tables = [...sql.matchAll(/create table public\.(\w+)/g)].map((m) => m[1]);
    for (const t of tables) expect(sql, t).toMatch(new RegExp(`'${t}'|public\\.${t} enable row level security`));
  });
});
