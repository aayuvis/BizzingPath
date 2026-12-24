/**
 * Validates content/ as it is ON DISK — what the app will actually load.
 * Fails (exit 1) on: a schema error, a wrong count, a quiz item without
 * exactly one correct answer, a pack with neither role-play nor drill, a
 * role-play file out of step with its pack, or content/ drifting from docs/.
 *
 *   npx tsx scripts/validate-content.ts
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import {
  LessonPack,
  Roleplay,
  Framework,
  PackIndex,
  LENSES,
  LEVELS,
  EXPECTED_TOTAL,
  expected,
} from "../lib/content/schemas";
import { JOURNEY_LESSONS } from "../lib/journeys";

const ROOT = join(__dirname, "..");
const C = join(ROOT, "content");
const errors: string[] = [];
const read = (p: string) => JSON.parse(readFileSync(p, "utf8"));

// framework
const fw = Framework.safeParse(read(join(C, "framework.json")));
if (!fw.success) errors.push(`framework.json: ${fw.error.message}`);
const items = new Set(fw.success ? fw.data.items.map((i) => i.id) : []);
if (items.size !== 64) errors.push(`framework.json: ${items.size} items, expected 64`);

// packs
let total = 0;
const ids = new Set<string>();
for (const lens of LENSES) {
  for (const level of LEVELS) {
    const dir = join(C, "packs", lens, level);
    const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")) : [];
    if (files.length !== expected(lens, level))
      errors.push(`${lens} ${level}: ${files.length} packs, expected ${expected(lens, level)}`);
    for (const f of files) {
      total++;
      const raw = read(join(dir, f));
      const r = LessonPack.safeParse(raw);
      if (!r.success) {
        for (const i of r.error.issues) errors.push(`${f}: ${i.path.join(".")}: ${i.message}`);
        continue;
      }
      const p = r.data;
      ids.add(p.id);
      if (`${p.id}.json` !== f) errors.push(`${f}: id ${p.id} does not match the file name`);
      if (p.lens !== lens || p.level !== level) errors.push(`${f}: filed under ${lens}/${level}`);
      if (!items.has(p.itemId)) errors.push(`${f}: item ${p.itemId} not in framework.json`);
      for (const q of p.quiz) {
        const marked = q.options.filter((o) => o.includes("✓") || /\(Correct\)/.test(o)).length;
        if (marked) errors.push(`${q.id}: a correct-answer mark leaked into the options`);
        if (q.answerIndex < 0 || q.answerIndex >= q.options.length) errors.push(`${q.id}: no correct answer`);
        if (new Set(q.options).size !== q.options.length) errors.push(`${q.id}: duplicate options`);
      }
      if (!p.roleplay && !p.drill) errors.push(`${f}: neither role-play nor drill`);
      if (p.roleplay) {
        const rpPath = join(C, "roleplays", `${p.roleplay.id}.json`);
        if (!existsSync(rpPath)) errors.push(`${f}: role-play file missing`);
        else {
          const rp = Roleplay.safeParse(read(rpPath));
          if (!rp.success) errors.push(`${p.roleplay.id}: ${rp.error.message}`);
          else if (JSON.stringify(rp.data) !== JSON.stringify(p.roleplay)) errors.push(`${p.roleplay.id}: differs from its pack`);
        }
      }
    }
  }
}
if (total !== EXPECTED_TOTAL) errors.push(`${total} packs, expected ${EXPECTED_TOTAL}`);

// the journeys: the same shape, filed apart
const jdir = join(C, "journeys");
const jfiles = readdirSync(jdir).filter((f) => f.endsWith(".json"));
for (const f of jfiles) {
  const r = LessonPack.safeParse(read(join(jdir, f)));
  if (!r.success) errors.push(...r.error.issues.map((i) => `${f}: ${i.path.join(".")}: ${i.message}`));
  else if (`${r.data.id}.json` !== f || !JOURNEY_LESSONS.includes(r.data.id)) errors.push(`${f}: not a journey lesson`);
  else for (const q of r.data.quiz) if (!q.options[q.answerIndex] || new Set(q.options).size !== q.options.length) errors.push(`${q.id}: options`);
}
if (jfiles.length !== JOURNEY_LESSONS.length) errors.push(`${jfiles.length} journey lessons, expected ${JOURNEY_LESSONS.length}`);

// index
const idx = PackIndex.safeParse(read(join(C, "index.json")));
if (!idx.success) errors.push(`index.json: ${idx.error.message}`);
else if (idx.data.length !== total || idx.data.some((e) => !ids.has(e.id))) errors.push("index.json out of step with packs/");

// orphan role-plays
for (const f of readdirSync(join(C, "roleplays")).filter((f) => f.endsWith(".json"))) {
  if (!ids.has(f.replace(/-rp\.json$/, ""))) errors.push(`roleplays/${f}: no pack`);
}

// drift: content/ must be exactly what the converter makes from docs/ now
try {
  execFileSync(process.execPath, ["--import", "tsx", join(ROOT, "scripts/convert-docs.ts"), "--check"], { stdio: "pipe", cwd: ROOT });
} catch (e) {
  const out = (e as { stderr?: Buffer }).stderr?.toString() ?? "";
  errors.push(`content/ is stale against docs/:\n${out.trim()}`);
}

if (errors.length) {
  console.error(`✗ content invalid — ${errors.length} problem(s):`);
  for (const e of errors.slice(0, 50)) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`✓ content valid: ${total} packs, ${jfiles.length} journey lessons, ${items.size} framework items, no drift from docs/`);
