/** The coach on this machine, for testing: the real handler, counts in memory. COACH_MODEL=… NODE_USE_ENV_PROXY=1 npx tsx scripts/coach-local.ts */
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { PILOT } from "../lib/coach/pilot";
import { gemini } from "../server/coach/gemini";
import { EMPTY, handle, settleIn, takeFrom } from "../server/coach/handler";

const packs = Object.fromEntries(PILOT.map((id) => [id, JSON.parse(readFileSync(`content/packs/${id.slice(0, 2)}/${id.slice(3, 5)}/${id}.json`, "utf8"))]));
const listen = gemini(readFileSync(process.env.GKEY_FILE ?? "/root/.gkey", "utf8").trim(), process.env.COACH_MODEL!);
const cfg = { origins: [process.env.COACH_ORIGINS ?? "http://localhost:3100"], codes: ["pilot-test"], priceIn: Number(process.env.COACH_PRICE_IN ?? 0), priceOut: Number(process.env.COACH_PRICE_OUT ?? 0) };
let t = EMPTY;
createServer(async (q, s) => {
  const parts: Buffer[] = [];
  for await (const c of q) parts.push(c as Buffer);
  const body = Buffer.concat(parts);
  const r = await handle(new Request("http://localhost/", { method: q.method, headers: q.headers as Record<string, string>, body: body.length ? body : undefined }), packs, cfg, {
    take: async (c, d, m) => { const [n, r] = takeFrom(t, c, d, m, 20, 1, 0.05); t = n; return r; },
    settle: async (m, usd) => void (t = settleIn(t, m, usd, 0.05)),
  }, listen);
  s.writeHead(r.status, Object.fromEntries(r.headers));
  s.end(await r.text());
}).listen(Number(process.env.COACH_PORT ?? 3199));
