/** The host's wrapper (Cloudflare Workers). Not live: it needs the owner's account and go-ahead (server/coach/README.md). */
import p1 from "../../content/packs/IN/L0/IN-L0-0.3.json";
import p2 from "../../content/packs/IN/L1/IN-L1-1.1.json";
import p3 from "../../content/packs/IN/L1/IN-L1-1.3.json";
import p4 from "../../content/packs/IN/L2/IN-L2-2.4.json";
import p5 from "../../content/packs/IN/L4/IN-L4-4.3.json";
import type { LessonPack } from "../../lib/content/schemas";
import { gemini } from "./gemini";
import { EMPTY, handle, settleIn, takeFrom, type Meter, type Tally } from "./handler";

const PACKS = Object.fromEntries(([p1, p2, p3, p4, p5] as unknown as LessonPack[]).map((p) => [p.id, p]));

interface Env {
  COACH_KEY: string; COACH_MODEL: string; COACH_CODES: string; COACH_ORIGINS: string;
  COACH_PRICE_IN: string; COACH_PRICE_OUT: string; COACH_PER_DAY: string; COACH_MONTHLY_USD: string;
  METER: { idFromName(n: string): unknown; get(id: unknown): Stub };
}
interface Stub { fetch(url: string, init: RequestInit): Promise<Response> }
interface State { storage: { get<T>(k: string): Promise<T | undefined>; put(k: string, v: unknown): Promise<void> }; blockConcurrencyWhile<T>(f: () => Promise<T>): Promise<T> }
/** The most one rehearsal can cost, both tries; set aside before each call. */
const EACH = 0.05;

export class MeterObject {
  constructor(private state: State, private env: Env) {}
  fetch(req: Request): Promise<Response> {
    return this.state.blockConcurrencyWhile(async () => {
      const m = (await req.json()) as { code?: string; day?: string; month: string; usd?: number };
      const t = (await this.state.storage.get<Tally>("t")) ?? EMPTY;
      if (m.usd !== undefined) {
        await this.state.storage.put("t", settleIn(t, m.month, m.usd, EACH));
        return new Response("ok");
      }
      const [next, r] = takeFrom(t, m.code!, m.day!, m.month, Number(this.env.COACH_PER_DAY), Number(this.env.COACH_MONTHLY_USD), EACH);
      await this.state.storage.put("t", next);
      return new Response(r);
    });
  }
}

const worker = {
  fetch(req: Request, env: Env): Promise<Response> {
    const stub = env.METER.get(env.METER.idFromName("one"));
    const ask = (b: object) => stub.fetch("https://meter/", { method: "POST", body: JSON.stringify(b) }).then((r) => r.text());
    const meter: Meter = { take: async (code, day, month) => (await ask({ code, day, month })) as "ok" | "today" | "month", settle: async (month, usd) => void (await ask({ month, usd })) };
    const list = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);
    return handle(req, PACKS, { origins: list(env.COACH_ORIGINS), codes: list(env.COACH_CODES), priceIn: Number(env.COACH_PRICE_IN), priceOut: Number(env.COACH_PRICE_OUT) }, meter, gemini(env.COACH_KEY, env.COACH_MODEL));
  },
};
export default worker;
