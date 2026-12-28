/**
 * docs/lessons/**.md + docs/01-framework.md → content/ (BUILD.md §5).
 *
 * Deterministic and idempotent: the same markdown always gives byte-identical
 * JSON (no timestamps, stable ordering). Never drops text: anything it cannot
 * place lands in the pack's `unparsed[]` and in content/_report.md.
 *
 *   npx tsx scripts/convert-docs.ts          # convert, write, fail on errors
 *   npx tsx scripts/convert-docs.ts --check  # convert in memory, compare with content/
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { parsePack, type PackDraft, type PackInput } from "../lib/content/parse-pack";
import { parseFramework } from "../lib/content/parse-framework";
import { detectFlags } from "../lib/content/flags";
import {
  LessonPack,
  Framework,
  Roleplay,
  LENSES,
  LEVELS,
  EXPECTED_PER_LEVEL,
  EXPECTED_TOTAL,
  expected,
  writtenFor,
  FLAG_KINDS,
  type Lens,
  type LevelKey,
} from "../lib/content/schemas";

import { JOURNEYS, JOURNEY_LESSONS } from "../lib/journeys";

const JOURNEY_DOCS = ["moved", "grew", "life", "ai", "calls"];
const ROOT = join(__dirname, "..");
const DOCS = join(ROOT, "docs");
const OUT = join(ROOT, "content");

/** India L0 v1 packs → v2 numbers (BUILD.md §5.3); also read from the doc and cross-checked. */
const IN_V1_MAP: Record<string, string> = { "0.1": "0.1", "0.2": "0.5", "0.3": "0.3", "0.4": "0.9" };

const PACK_HEAD = /^## Lesson (v2 )?(\d\.\d{1,2}|A\d):\s*(.*)$/;

interface Ignored {
  file: string;
  line: number;
  heading: string;
  text: string;
}

export interface ConvertResult {
  files: Map<string, string>; // relative path under content/ → contents
  errors: string[];
  report: string;
  packs: PackDraft[];
  journeyPacks: PackDraft[];
}

const json = (v: unknown) => JSON.stringify(v, null, 2) + "\n";

function splitH2(md: string): { heading: string; line: number; lines: string[] }[] {
  const out: { heading: string; line: number; lines: string[] }[] = [];
  md.split("\n").forEach((l, i) => {
    if (/^## /.test(l)) out.push({ heading: l.slice(3).trim(), line: i + 1, lines: [] });
    else if (out.length) out[out.length - 1].lines.push(l);
  });
  return out;
}

export function convert(): ConvertResult {
  const errors: string[] = [];
  const files = new Map<string, string>();
  const ignored: Ignored[] = [];
  const perPack: { id: string; warnings: string[]; errors: string[] }[] = [];
  const packs: PackDraft[] = [];

  // ── framework
  const fw = parseFramework(readFileSync(join(DOCS, "01-framework.md"), "utf8"));
  errors.push(...fw.errors.map((e) => `framework: ${e}`));
  const fwParsed = Framework.safeParse(fw.framework);
  if (!fwParsed.success) errors.push(`framework.json schema: ${fwParsed.error.message}`);
  const fwItems = new Map(fw.framework.items.map((it) => [it.id as string, it]));
  files.set("framework.json", json(fw.framework));

  // ── packs
  for (const lens of LENSES) {
    for (const level of writtenFor(lens)) {
      const rel = `docs/lessons/${lens}/${lens}-${level}.md`;
      const path = join(ROOT, rel);
      if (!existsSync(path)) {
        errors.push(`missing file ${rel}`);
        continue;
      }
      const md = readFileSync(path, "utf8").replace(/\r\n/g, "\n");
      const h2s = splitH2(md);

      // The India L0 v1 → v2 map, as the doc states it.
      let v1Map: Record<string, string> | null = null;
      const mapSec = h2s.find((s) => /^Map to framework version 2/.test(s.heading));
      if (mapSec) {
        v1Map = {};
        const text = mapSec.lines.join(" ");
        for (const m of text.matchAll(/(\d\.\d+)(?: above)? covers v2(?: rule)? (\d\.\d+)/g)) v1Map[m[1]] = m[2];
        const expected = lens === "IN" && level === "L0" ? IN_V1_MAP : null;
        if (!expected || JSON.stringify(v1Map) !== JSON.stringify(expected))
          errors.push(`${rel}: v1→v2 map in the doc (${JSON.stringify(v1Map)}) differs from BUILD.md §5.3`);
      }
      const mapLine = mapSec?.line ?? Infinity;

      for (const sec of h2s) {
        const m = PACK_HEAD.exec(`## ${sec.heading}`);
        if (!m) {
          ignored.push({ file: rel, line: sec.line, heading: sec.heading, text: sec.lines.join("\n").trim() });
          continue;
        }
        const [, v2tag, num, title] = m;
        let itemId = num;
        let v1Number: string | null = null;
        if (lens === "IN" && level === "L0" && !v2tag && sec.line < mapLine) {
          v1Number = num;
          itemId = (v1Map ?? IN_V1_MAP)[num];
          if (!itemId) {
            errors.push(`${rel}:${sec.line}: v1 pack ${num} has no v2 mapping`);
            continue;
          }
        }
        const input: PackInput = {
          file: rel,
          lens: lens as Lens,
          level: level as LevelKey,
          itemId,
          v1Number,
          title: title.trim(),
          heading: sec.heading,
          headingLine: sec.line,
          lines: sec.lines,
        };
        const r = parsePack(input);
        r.pack.flags = detectFlags(r.pack, r.warnings);
        const fi = fwItems.get(itemId);
        if (!fi) r.errors.push(`item ${itemId} is not in framework.json`);
        else {
          // The app names levels from framework.json; a differing Meta label is worth a look, not a failure.
          const want = fi.levelKey === "AD" ? String(fi.levelName) : `${fi.level} ${fi.levelName}`;
          const got = typeof r.pack.meta.level === "string" ? r.pack.meta.level : "";
          if (got && got.replace(/,/, "") !== want) r.warnings.push(`Meta level reads "${got}" (framework: "${want}")`);
        }
        if (packs.some((p) => p.id === r.pack.id)) r.errors.push(`duplicate pack id`);
        const ok = LessonPack.safeParse(r.pack);
        if (!ok.success) {
          for (const iss of ok.error.issues) r.errors.push(`schema: ${iss.path.join(".") || "(pack)"}: ${iss.message}`);
        }
        if (r.pack.roleplay) {
          const rp = Roleplay.safeParse(r.pack.roleplay);
          if (!rp.success) for (const iss of rp.error.issues) r.errors.push(`roleplay schema: ${iss.path.join(".")}: ${iss.message}`);
        }
        perPack.push({ id: r.pack.id, warnings: r.warnings, errors: r.errors });
        errors.push(...r.errors.map((e) => `${r.pack.id}: ${e}`));
        packs.push(r.pack);
      }
    }
  }

  // ── the opt-in journeys: same lesson format, their own files
  const journeyPacks: PackDraft[] = [];
  for (const j of JOURNEY_DOCS) {
    const rel = `docs/journeys/${j}.md`;
    for (const sec of splitH2(readFileSync(join(ROOT, rel), "utf8"))) {
      const m = /^Lesson ([MUHW]\d{1,2}): (.*)$/.exec(sec.heading);
      if (!m) {
        errors.push(`${rel}:${sec.line}: not a lesson: ${sec.heading}`);
        continue;
      }
      const r = parsePack({ file: rel, lens: "US", level: "L2", itemId: m[1], v1Number: null, title: m[2].trim(), heading: sec.heading, headingLine: sec.line, lines: sec.lines });
      r.pack.flags = detectFlags(r.pack, r.warnings);
      const ok = LessonPack.safeParse(r.pack);
      if (!ok.success) for (const iss of ok.error.issues) r.errors.push(`schema: ${iss.path.join(".") || "(pack)"}: ${iss.message}`);
      const builds = JOURNEYS.builds[m[1]];
      if (!builds || builds.join(", ") !== r.pack.meta.builds) r.errors.push(`builds: the doc says ${r.pack.meta.builds}, data/journeys says ${builds?.join(", ")}`);
      for (const b of builds ?? []) if (!fwItems.has(b)) r.errors.push(`builds: ${b} is not in framework.json`);
      perPack.push({ id: r.pack.id, warnings: r.warnings, errors: r.errors });
      errors.push(...r.errors.map((e) => `${r.pack.id}: ${e}`));
      journeyPacks.push(r.pack);
      files.set(`journeys/${r.pack.id}.json`, json(r.pack));
    }
  }
  if (journeyPacks.length !== JOURNEY_LESSONS.length) errors.push(`journeys: ${journeyPacks.length} lessons, expected ${JOURNEY_LESSONS.length}`);

  // ── stable order: lens, then level, then framework order
  const orderOf = (id: string) => (fwItems.get(id)?.order as number) ?? 99;
  packs.sort(
    (a, b) =>
      LENSES.indexOf(a.lens) - LENSES.indexOf(b.lens) ||
      LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) ||
      orderOf(a.itemId) - orderOf(b.itemId),
  );

  for (const p of packs) {
    files.set(`packs/${p.lens}/${p.level}/${p.id}.json`, json(p));
    if (p.roleplay) files.set(`roleplays/${p.roleplay.id}.json`, json(p.roleplay));
  }
  const warnCount = new Map(perPack.map((x) => [x.id, x.warnings.length]));
  files.set(
    "index.json",
    json(
      packs.map((p) => ({
        id: p.id,
        lens: p.lens,
        level: p.level,
        itemId: p.itemId,
        title: p.title,
        flags: [...new Set(p.flags.map((f) => f.kind))].sort(),
        warnings: warnCount.get(p.id) ?? 0,
      })),
    ),
  );

  // ── counts
  const counts: Record<string, Record<string, number>> = {};
  for (const lens of LENSES) {
    counts[lens] = {};
    for (const level of LEVELS) counts[lens][level] = packs.filter((p) => p.lens === lens && p.level === level).length;
  }
  for (const lens of LENSES)
    for (const level of LEVELS)
      if (counts[lens][level] !== expected(lens, level))
        errors.push(`count ${lens} ${level}: ${counts[lens][level]}, expected ${expected(lens, level)}`);
  if (packs.length !== EXPECTED_TOTAL) errors.push(`total packs ${packs.length}, expected ${EXPECTED_TOTAL}`);

  const report = buildReport({ counts, packs, journeys: journeyPacks, perPack, errors, ignored, fwWarnings: fw.warnings, fwCount: fw.framework.items.length });
  files.set("_report.md", report);
  return { files, errors, report, packs, journeyPacks };
}

function buildReport(a: {
  counts: Record<string, Record<string, number>>;
  packs: PackDraft[];
  journeys: PackDraft[];
  perPack: { id: string; warnings: string[]; errors: string[] }[];
  errors: string[];
  ignored: Ignored[];
  fwWarnings: string[];
  fwCount: number;
}): string {
  const L: string[] = [];
  const total = a.packs.length;
  L.push("# Content report");
  L.push("");
  L.push("Generated by `scripts/convert-docs.ts` from `docs/`. Do not edit — re-run the converter.");
  L.push("");
  L.push(`**Result:** ${a.errors.length ? `❌ ${a.errors.length} error(s) — build fails` : "✅ no errors"} · ${total} packs · ${a.fwCount} framework items · ${a.packs.filter((p) => p.roleplay).length} role-plays · ${a.packs.filter((p) => p.drill).length} drills`);
  L.push("");
  L.push("## Packs per lens × level");
  L.push("");
  L.push(`| Lens | ${LEVELS.join(" | ")} | Total |`);
  L.push(`|---|${LEVELS.map(() => "---:").join("|")}|---:|`);
  for (const lens of LENSES) {
    const row = LEVELS.map((lv) => {
      const n = a.counts[lens][lv];
      const want = expected(lens, lv);
      return n !== want ? `**${n}** (want ${want})` : want ? String(n) : "not written";
    });
    L.push(`| ${lens} | ${row.join(" | ")} | ${LEVELS.reduce((s, lv) => s + a.counts[lens][lv], 0)} |`);
  }
  L.push(`| expected | ${LEVELS.map((lv) => EXPECTED_PER_LEVEL[lv]).join(" | ")} | 64 |`);
  L.push("");

  L.push("## Errors (fail the build)");
  L.push("");
  if (!a.errors.length) L.push("None.");
  else for (const e of a.errors) L.push(`- ${e}`);
  L.push("");

  L.push("## Journeys");
  L.push("");
  L.push(`Opt-in lessons from docs/journeys: ${a.journeys.length}. For the lawyer before anything stronger is said: ${a.journeys.filter((p) => p.flags.some((f) => f.kind === "legal_review")).map((p) => `${p.itemId} ${p.title}`).join("; ")}.`);
  L.push("");
  L.push("## Content gaps (needs the owner)");
  L.push("");
  L.push("The doc has nothing for these. The converter records them on the pack as `gaps[]` and does not fill them in.");
  L.push("");
  const gapped = a.packs.filter((p) => p.gaps.length);
  if (!gapped.length) L.push("None.");
  for (const p of gapped) L.push(`- **${p.id}** ${p.title} (${p.source.file}:${p.source.headingLine}): ${p.gaps.join("; ")}`);
  L.push("");

  L.push("## Content flags");
  L.push("");
  L.push("From the last content sweep (BUILD.md §5.6). Flags are surfaced in `/admin/content`; the text is not changed.");
  L.push("");
  L.push("| Flag | Packs |");
  L.push("|---|---:|");
  for (const k of FLAG_KINDS) L.push(`| \`${k}\` | ${a.packs.filter((p) => p.flags.some((f) => f.kind === k)).length} |`);
  L.push("");
  for (const k of FLAG_KINDS) {
    const hit = a.packs.filter((p) => p.flags.some((f) => f.kind === k));
    L.push(`### \`${k}\` (${hit.length})`);
    L.push("");
    if (!hit.length) L.push("None.");
    for (const p of hit) {
      const fs = p.flags.filter((f) => f.kind === k).map((f) => (f.where ? `${f.reason} — ${f.where}` : f.reason));
      L.push(`- **${p.id}** ${p.title}: ${fs.join("; ")}`);
    }
    L.push("");
  }

  L.push("## Warnings (do not fail the build)");
  L.push("");
  // Aggregate by message shape first, then per pack.
  const shapes = new Map<string, string[]>();
  for (const x of a.perPack)
    for (const w of x.warnings) {
      const shape = w.replace(/\d+/g, "N").replace(/"[^"]*"/g, '"…"');
      if (!shapes.has(shape)) shapes.set(shape, []);
      shapes.get(shape)!.push(x.id);
    }
  L.push("### Summary by kind");
  L.push("");
  L.push("| Warning | Packs |");
  L.push("|---|---:|");
  for (const [shape, ids] of [...shapes].sort((x, y) => y[1].length - x[1].length || x[0].localeCompare(y[0])))
    L.push(`| ${shape.replace(/\|/g, "\\|")} | ${ids.length} |`);
  L.push("");
  if (a.fwWarnings.length) {
    L.push("### Framework");
    L.push("");
    for (const w of a.fwWarnings) L.push(`- ${w}`);
    L.push("");
  }
  L.push("### Per pack");
  L.push("");
  for (const x of a.perPack.filter((p) => p.warnings.length).sort((p, q) => p.id.localeCompare(q.id))) {
    L.push(`- **${x.id}**: ${x.warnings.join(" · ")}`);
  }
  L.push("");

  L.push("## Unparsed text");
  L.push("");
  L.push("Kept on the pack as `unparsed[]`. Nothing is dropped; each block below needs a decision (a converter rule, or a doc fix).");
  L.push("");
  const withUnparsed = a.packs.filter((p) => p.unparsed.length);
  if (!withUnparsed.length) L.push("None.");
  for (const p of withUnparsed) {
    L.push(`### ${p.id} (${p.source.file}:${p.source.headingLine})`);
    L.push("");
    for (const u of p.unparsed) {
      L.push(`- *${u.section}*:`);
      L.push("");
      L.push("  ```text");
      for (const line of u.text.split("\n")) L.push(`  ${line}`);
      L.push("  ```");
    }
    L.push("");
  }

  L.push("## Sections that are not packs");
  L.push("");
  L.push("These `## ` sections are not lesson packs and are not converted. Their text is kept here.");
  L.push("");
  for (const g of a.ignored) {
    L.push(`### ${g.file}:${g.line} — ${g.heading}`);
    L.push("");
    if (g.text) for (const line of g.text.split("\n")) L.push(`> ${line}`);
    else L.push("(empty)");
    L.push("");
  }
  return L.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
}

// Directories under content/ that the converter owns (the rest — words/, tools/ — it leaves alone).
const OWNED = ["packs", "roleplays", "journeys"];
const OWNED_FILES = ["framework.json", "index.json", "_report.md"];

function listFiles(dir: string, base = dir): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    return e.isDirectory() ? listFiles(p, base) : [relative(base, p)];
  });
}

function main() {
  const check = process.argv.includes("--check");
  const r = convert();
  if (r.errors.length) {
    console.error(`✗ ${r.errors.length} conversion error(s):`);
    for (const e of r.errors.slice(0, 40)) console.error(`  ✗ ${e}`);
    if (r.errors.length > 40) console.error(`  … and ${r.errors.length - 40} more (see content/_report.md)`);
  }
  if (check) {
    let drift = 0;
    const onDisk = new Set(
      [...OWNED.flatMap((d) => listFiles(join(OUT, d)).map((f) => join(d, f))), ...OWNED_FILES.filter((f) => existsSync(join(OUT, f)))].filter(
        (f) => !f.startsWith("roleplays/_personas"),
      ),
    );
    for (const [rel, body] of r.files) {
      onDisk.delete(rel);
      const p = join(OUT, rel);
      if (!existsSync(p) || readFileSync(p, "utf8") !== body) {
        drift++;
        if (drift <= 10) console.error(`changed: content/${rel}`);
      }
    }
    for (const rel of onDisk) {
      drift++;
      console.error(`stale: content/${rel}`);
    }
    if (drift) {
      console.error(`${drift} file(s) differ — run: npx tsx scripts/convert-docs.ts`);
      process.exit(1);
    }
    console.log(`content/ is up to date (${r.files.size} files)`);
  } else {
    for (const d of OWNED) {
      const p = join(OUT, d);
      if (!existsSync(p)) continue;
      for (const f of listFiles(p)) if (!f.startsWith("_personas")) rmSync(join(p, f));
    }
    for (const [rel, body] of r.files) {
      const p = join(OUT, rel);
      mkdirSync(join(p, ".."), { recursive: true });
      writeFileSync(p, body);
    }
    console.log(`wrote ${r.files.size} files to content/`);
  }
  const summary = r.report.split("\n").find((l) => l.startsWith("**Result:**"));
  console.log(summary);
  if (r.errors.length) process.exit(1);
}

if (require.main === module) main();
