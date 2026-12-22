/**
 * The coach's one door: POST a rehearsal, get a scorecard. Nothing said is written down:
 * the audio and transcript live only in this request. The meter keeps counts and cents.
 */
import { z } from "zod";
import type { LessonPack } from "../../lib/content/schemas";
import { MAX_SECS, turnsOf } from "../../lib/coach/pilot";
import { NoScore, score, type Listen } from "./score";

export interface Meter {
  /** Take a place before spending; the reason when there is none. */
  take(code: string, day: string, month: string): Promise<"ok" | "today" | "month">;
  settle(month: string, usd: number): Promise<void>;
}
export interface Config { origins: string[]; codes: string[]; priceIn: number; priceOut: number }

const WAV = /^UklGR[A-Za-z0-9+/]+=*$/; // "RIFF"
const Body = z.object({ code: z.string().max(40), pack: z.string().max(20), answers: z.array(z.object({ audio: z.string().max(((MAX_SECS + 2) * 32_000 * 4) / 3), secs: z.number().min(0).max(MAX_SECS + 2) })).min(1).max(2) });

export async function handle(req: Request, packs: Record<string, LessonPack>, cfg: Config, meter: Meter, listen: Listen, now = new Date()): Promise<Response> {
  const origin = req.headers.get("origin") ?? "";
  if (!cfg.origins.includes(origin)) return new Response(null, { status: 403 });
  const head = { "access-control-allow-origin": origin, vary: "origin", "cache-control": "no-store", "content-type": "application/json" };
  const say = (status: number, body: object) => new Response(JSON.stringify(body), { status, headers: head });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...head, "access-control-allow-headers": "content-type", "access-control-allow-methods": "POST", "access-control-max-age": "86400" } });
  if (req.method !== "POST") return say(405, { error: "bad" });
  if (Number(req.headers.get("content-length") ?? 0) > 4_200_000) return say(413, { error: "bad" });
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success || b.data.answers.some((a) => !WAV.test(a.audio))) return say(400, { error: "bad" });
  if (!cfg.codes.includes(b.data.code)) return say(401, { error: "code" });
  const pack = Object.hasOwn(packs, b.data.pack) ? packs[b.data.pack] : null;
  if (!pack || b.data.answers.length !== turnsOf(pack).length) return say(400, { error: "bad" });
  const day = now.toISOString().slice(0, 10);
  const month = day.slice(0, 7);
  const place = await meter.take(b.data.code, day, month);
  if (place !== "ok") return say(429, { error: place });
  try {
    const r = await score(pack, b.data.answers, listen);
    await meter.settle(month, (r.tokensIn * cfg.priceIn + r.tokensOut * cfg.priceOut) / 1e6);
    return say(200, r.card);
  } catch (e) {
    return say(e instanceof NoScore ? 502 : 500, { error: "noscore" });
  }
}

/** Counts in one place. `held` is money set aside for calls still running, so many at once cannot pass the cap. */
export interface Tally { day: string; month: string; by: Record<string, number>; usd: number; held: number }
export const EMPTY: Tally = { day: "", month: "", by: {}, usd: 0, held: 0 };
export function takeFrom(t: Tally, code: string, day: string, month: string, perDay: number, cap: number, each: number): [Tally, "ok" | "today" | "month"] {
  const n: Tally = { day, month, by: t.day === day ? t.by : {}, usd: t.month === month ? t.usd : 0, held: t.month === month ? t.held : 0 };
  if ((n.by[code] ?? 0) >= perDay) return [n, "today"];
  if (n.usd + n.held + each > cap) return [n, "month"];
  return [{ ...n, by: { ...n.by, [code]: (n.by[code] ?? 0) + 1 }, held: n.held + each }, "ok"];
}
export const settleIn = (t: Tally, month: string, usd: number, each: number): Tally => (t.month === month ? { ...t, usd: t.usd + usd, held: Math.max(0, t.held - each) } : t);
