/**
 * docs/01-framework.md → Framework (BUILD.md §5.4).
 * Items come from "Framework v2: the full skill tree" only. Pillar, meaning and
 * per-lens bridge lines come from the earlier Level 3 / Level 4 / American
 * door tables, which are still current. hardestFor comes from the v1 L0–L2
 * tables, matched by exact title only (v1 numbering differs from v2).
 */
import { tokenize, type Block } from "./blocks";
import { LENSES, type LevelKey, type Lens } from "./schemas";

const LEVEL_META: Record<LevelKey, { level: number | "AD"; name: string }> = {
  L0: { level: 0, name: "Landing" },
  L1: { level: 1, name: "Contributor" },
  L2: { level: 2, name: "Career" },
  L3: { level: 3, name: "Manager" },
  L4: { level: 4, name: "Executive" },
  AD: { level: "AD", name: "American door" },
};

const LENS_COLUMN: Record<string, Lens> = {
  india: "IN",
  china: "CN",
  germany: "DE",
  japan: "JP",
  korea: "KR",
  "south korea": "KR",
};

const PILLAR: Record<string, string> = {
  clarity: "Clarity",
  "clarity and communication": "Clarity",
  power: "Power",
  network: "Network",
  "network effect": "Network",
  execution: "Execution",
  strategy: "Strategy",
  "strategy and legacy": "Strategy",
};

export interface FrameworkParse {
  framework: {
    levels: {
      key: LevelKey;
      level: number | "AD";
      name: string;
      frameworkName: string;
      itemNoun: string;
      items: string[];
    }[];
    items: Record<string, unknown>[];
  };
  warnings: string[];
  errors: string[];
}

interface Section {
  depth: number;
  heading: string;
  line: number;
  lines: string[];
}

function sections(md: string): Section[] {
  const out: Section[] = [];
  md.split("\n").forEach((l, i) => {
    const m = /^(#{2,3})\s+(.*)$/.exec(l);
    if (m) out.push({ depth: m[1].length, heading: m[2].trim(), line: i + 1, lines: [] });
    else if (out.length) out[out.length - 1].lines.push(l);
  });
  return out;
}

function levelKeyOf(heading: string): LevelKey | null {
  if (/^American door/i.test(heading)) return "AD";
  const m = /^Level (\d)/.exec(heading);
  return m ? (`L${m[1]}` as LevelKey) : null;
}

function firstTable(lines: string[], line: number): Extract<Block, { type: "table" }> | null {
  const t = tokenize(lines, line + 1).find((b) => b.type === "table");
  return (t as Extract<Block, { type: "table" }>) ?? null;
}

export function parseFramework(md: string): FrameworkParse {
  const warnings: string[] = [];
  const errors: string[] = [];
  const secs = sections(md);
  const v2Start = secs.findIndex((s) => s.depth === 2 && /^Framework v2/.test(s.heading));
  if (v2Start < 0) {
    errors.push('No "Framework v2: the full skill tree" section');
    return { framework: { levels: [], items: [] }, warnings, errors };
  }

  // ── bridge tables (## Level 3 / ## Level 4 / ## American door, before v2)
  const bridge: Record<string, { pillar?: string; meaning?: string; bridge: Record<string, string>; title: string }> = {};
  for (const s of secs.slice(0, v2Start)) {
    if (s.depth !== 2) continue;
    const key = levelKeyOf(s.heading);
    if (key !== "L3" && key !== "L4" && key !== "AD") continue;
    const t = firstTable(s.lines, s.line);
    if (!t) continue;
    const cols = t.columns.map((c) => c.toLowerCase().replace(/^\\?#$/, "#"));
    const idx = (name: string) => cols.findIndex((c) => c === name);
    const iId = 0;
    const iPillar = idx("pillar");
    const iTitle = cols.findIndex((c) => c === "law" || c === "rule");
    const iMeaning = idx("what it means");
    for (const row of t.rows) {
      const id = row[iId].replace(/^\\/, "");
      const b: Record<string, string> = {};
      cols.forEach((c, i) => {
        const lens = LENS_COLUMN[c];
        if (lens) b[lens] = row[i];
      });
      let pillar: string | undefined;
      if (iPillar >= 0) {
        pillar = PILLAR[row[iPillar].toLowerCase()];
        if (!pillar) warnings.push(`Framework ${id}: unknown pillar "${row[iPillar]}"`);
      }
      bridge[id] = {
        pillar,
        meaning: iMeaning >= 0 ? row[iMeaning] : undefined,
        bridge: b,
        title: iTitle >= 0 ? row[iTitle] : "",
      };
    }
  }

  // ── v1 L0–L2 tables, for "Hardest for"
  const hardest: Record<string, string> = {};
  for (const s of secs.slice(0, v2Start)) {
    if (s.depth !== 3) continue;
    const key = levelKeyOf(s.heading);
    if (key !== "L0" && key !== "L1" && key !== "L2") continue;
    const t = firstTable(s.lines, s.line);
    if (!t) continue;
    const cols = t.columns.map((c) => c.toLowerCase());
    const iTitle = 1;
    const iHard = cols.indexOf("hardest for");
    if (iHard < 0) continue;
    for (const row of t.rows) hardest[`${key}:${row[iTitle]}`] = row[iHard];
  }

  // ── v2 tables
  const levels: FrameworkParse["framework"]["levels"] = [];
  const items: Record<string, unknown>[] = [];
  for (const s of secs.slice(v2Start + 1)) {
    if (s.depth === 2) break;
    const key = levelKeyOf(s.heading);
    if (!key) continue;
    const frameworkName = s.heading.replace(/^(Level \d|American door):\s*/, "").trim();
    const t = firstTable(s.lines, s.line);
    if (!t) {
      errors.push(`Framework v2 ${s.heading}: no table`);
      continue;
    }
    const cols = t.columns.map((c) => c.toLowerCase());
    const itemNoun = t.columns[1];
    const iSkills = cols.findIndex((c) => c.startsWith("skills"));
    const iRp = cols.findIndex((c) => c.startsWith("signature role-play"));
    const iTool = cols.findIndex((c) => c === "tool");
    const ids: string[] = [];
    t.rows.forEach((row, order) => {
      const id = row[0].replace(/^\\/, "");
      const title = row[1];
      const skills = (row[iSkills] ?? "")
        .split(/(?<=\.)\s+(?=\S)/)
        .map((x) => x.replace(/\.$/, "").trim())
        .filter(Boolean);
      const extra = bridge[id];
      if ((key === "L3" || key === "L4" || key === "AD") && !extra)
        warnings.push(`Framework ${id}: no bridge row`);
      if (extra && extra.title && extra.title !== title)
        warnings.push(`Framework ${id}: v2 title "${title}" vs bridge table "${extra.title}"`);
      const bridgeLines = extra?.bridge;
      if (bridgeLines && Object.keys(bridgeLines).length !== LENSES.length - 1) // none for the United States: nothing to bridge
        warnings.push(`Framework ${id}: ${Object.keys(bridgeLines).length} bridge lines`);
      const item: Record<string, unknown> = {
        id,
        level: LEVEL_META[key].level,
        levelKey: key,
        levelName: LEVEL_META[key].name,
        frameworkName,
        itemNoun,
        title,
        order: order + 1,
      };
      if (extra?.pillar) item.pillar = extra.pillar;
      if (extra?.meaning) item.meaning = extra.meaning;
      if (bridgeLines && Object.keys(bridgeLines).length) item.bridge = bridgeLines;
      item.skills = skills;
      item.signatureRoleplay = row[iRp] ?? "";
      if (iTool >= 0 && row[iTool]) item.tool = row[iTool];
      const h = hardest[`${key}:${title}`];
      if (h) item.hardestFor = h;
      items.push(item);
      ids.push(id);
    });
    levels.push({ key, level: LEVEL_META[key].level, name: LEVEL_META[key].name, frameworkName, itemNoun, items: ids });
  }
  return { framework: { levels, items }, warnings, errors };
}
