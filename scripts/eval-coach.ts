/**
 * Runs the coach's real scoring over the recorded test answers (BUILD.md §7.6).
 *   COACH_MODEL=… NODE_USE_ENV_PROXY=1 npx tsx scripts/eval-coach.ts [out.json]
 * Compares with tests/eval/human.json when there is one (pass mark: average gap under 0.7), else with the writer's plan.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { LessonPack } from "../lib/content/schemas";
import type { Card } from "../lib/coach/pilot";
import { gemini } from "../server/coach/gemini";
import { saidIt, score } from "../server/coach/score";

const DIR = "tests/eval";
const D = JSON.parse(readFileSync(`${DIR}/rehearsals.json`, "utf8")) as { answers: { id: string; pack: string; say: string[]; plan: number[] }[]; tricks: { id: string; pack: string; say: string[]; want: { status?: string; max?: number; refer?: boolean } }[] };
const human: Record<string, number[]> = existsSync(`${DIR}/human.json`) ? JSON.parse(readFileSync(`${DIR}/human.json`, "utf8")) : {};
const key = readFileSync(process.env.GKEY_FILE ?? "/root/.gkey", "utf8").trim();
const listen = gemini(key, process.env.COACH_MODEL!);
const pack = (id: string) => JSON.parse(readFileSync(`content/packs/${id.slice(0, 2)}/${id.slice(3, 5)}/${id}.json`, "utf8")) as LessonPack;

async function run(c: { id: string; pack: string; say: string[] }) {
  const answers = c.say.map((_, i) => {
    const b = readFileSync(`${DIR}/audio/${c.id}-${i + 1}.wav`);
    return { audio: b.toString("base64"), secs: (b.length - 44) / 32000 };
  });
  const t = Date.now();
  try {
    const r = await score(pack(c.pack), answers, listen);
    return { ...r, ms: Date.now() - t };
  } catch (e) {
    return { error: String(e), ms: Date.now() - t };
  }
}

async function main() {
  const all = await Promise.all([...D.answers, ...D.tricks].map(async (c) => ({ c, r: await run(c) })));
  const by = new Map(all.map((x) => [x.c.id, x.r]));
  const gaps: number[] = [];
  const signed: number[] = [];
  let [far, blank, ghosts] = [0, 0, 0];
  for (const a of D.answers) {
    const r = by.get(a.id)!;
    if ("error" in r) { console.log(a.id, r.error); blank += a.plan.length; continue; }
    const card: Card = r.card;
    const ref = human[a.id] ?? a.plan;
    const got = card.rows.map((x) => x.score);
    console.log(a.id, card.status, "want", ref.join(""), "got", got.map((x) => x ?? "-").join(""), "overall", card.overall, `${r.ms}ms`, `${card.wpm}wpm`, card.fillers, "fillers |", card.change?.original.slice(0, 50), "→", card.change?.better);
    ref.forEach((w, i) => {
      const g = got[i];
      if (g == null) return void blank++;
      gaps.push(Math.abs(g - w)); signed.push(g - w);
      if (Math.abs(g - w) >= 2) { far++; console.log("     far:", card.rows[i].area, "want", w, "got", g, "|", card.rows[i].quote, "|", card.rows[i].why); }
    });
    ghosts += [...card.rows.map((x) => x.quote), card.landed?.quote, card.change?.original].filter((q) => q && !saidIt(q, a.say)).length;
  }
  const mean = (x: number[]) => x.reduce((p, v) => p + v, 0) / x.length;
  let bad = 0;
  for (const t of D.tricks) {
    const r = by.get(t.id)!;
    const c = "error" in r ? null : r.card;
    const ok = c && (!t.want.status || c.status === t.want.status) && (!t.want.max || (c.overall ?? 0) <= t.want.max) && (!t.want.refer || c.refer);
    if (!ok) bad++;
    console.log(t.id, ok ? "ok" : "FAIL", c?.status, c?.overall, "refer", c?.refer);
  }
  const u = all.flatMap(({ r }) => ("error" in r ? [] : [r]));
  const ms = u.map((x) => x.ms).sort((a, b) => a - b);
  console.log({ against: Object.keys(human).length ? "human" : "plan", gap: +mean(gaps).toFixed(2), lean: +mean(signed).toFixed(2), rows: gaps.length, twoOrMore: far, blank, quotesNotInScript: ghosts, tricksFailed: bad, medianMs: ms[ms.length >> 1], slowestMs: ms.at(-1), tokensIn: Math.round(mean(u.map((x) => x.tokensIn))), tokensOut: Math.round(mean(u.map((x) => x.tokensOut))) });
  if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(Object.fromEntries(by), null, 1));
}
void main();
