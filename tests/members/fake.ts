/** Stand-ins for Supabase and Stripe, just enough to run the real server/members code against. Nothing leaves the machine. */
import { createHmac } from "node:crypto";
import type { Fetch, Sub } from "../../server/members/stripe";
import type { Row } from "../../server/members/supabase";

export const ENV = { SUPABASE_URL: "https://db.test", SUPABASE_SERVICE_KEY: "sb_secret_test", STRIPE_SECRET_KEY: "sk_test_x", STRIPE_WEBHOOK_SECRET: "whsec_test", TESTER_CODE: "GREEN-DOOR-77", CODES_PER_DAY: "90", MONTHLY_CENTS: "690", YEARLY_CENTS: "6900" };
export const CODE = "123456";
const DAY = 86400;
type Obj = Record<string, unknown> & { id: string };
type Any = Record<string, never>;

/** a[b][0]=1 → { a: { b: ["1"] } } */
function parse(p: URLSearchParams) {
  const o: Any = {};
  for (const [k, v] of p) {
    const at = k.replace(/\]/g, "").split("[");
    let x = o as Record<string, unknown>;
    at.forEach((s, i) => { if (i === at.length - 1) x[s] = v; else x = (x[s] ??= {}) as Record<string, unknown>; });
  }
  return o as unknown as Record<string, string> & Record<string, Record<string, Record<string, string>>>;
}

export class Fake {
  users = new Map<string, { id: string; email: string }>();
  rows = new Map<string, Row>();
  testers = new Set<string>();
  hits = new Map<string, number>();
  revoked = new Set<string>();
  mails: string[] = [];
  links = new Set<string>();
  counts: [string, string][] = [];
  /** has 0003_usage.sql been run */
  counting = true;
  /** has 0004_news.sql been run */
  newsReady = true;
  things = { products: [] as Obj[], prices: [] as Obj[], customers: [] as Obj[], sessions: [] as Obj[], portals: [] as Obj[] };
  subs: (Sub & { discount?: string })[] = [];
  /** every request, to check what was sent */
  log: { method: string; url: string; body: string; headers: Record<string, string> }[] = [];
  /** any request whose address contains this fails with a 500 */
  broken = "";
  now = () => Date.now();
  payPage = "https://pay.test/";
  private n = 0;
  id = (p: string) => `${p}_${++this.n}`;

  fetch: Fetch = async (url, init = {}) => {
    const u = new URL(url), method = init.method ?? "GET", body = String(init.body ?? ""), headers = init.headers as Record<string, string>;
    this.log.push({ method, url, body, headers });
    if (this.broken && url.includes(this.broken)) return new Response("{}", { status: 500 });
    const r = u.host === "db.test" ? this.supabase(method, u, body, headers) : u.host === "api.stripe.com" ? this.stripe(method, u, body) : null;
    if (!r) throw new Error(`unexpected request: ${method} ${url}`);
    return new Response(r[1] === null ? null : JSON.stringify(r[1]), { status: r[0] });
  };

  private session(u: { id: string; email: string }) {
    return { access_token: `access.${u.id}`, refresh_token: this.id(`refresh.${u.id}`), expires_in: 3600, user: u };
  }
  private supabase(method: string, u: URL, body: string, h: Record<string, string>): [number, unknown] {
    if (h.apikey !== ENV.SUPABASE_SERVICE_KEY) return [401, {}];
    const b = body ? JSON.parse(body) : {}, p = u.pathname;
    if (p === "/auth/v1/otp") { this.mails.push(b.email); return [200, {}]; }
    if (p === "/auth/v1/admin/users") {
      if ([...this.users.values()].some((x) => x.email === b.email)) return [422, { error_code: "email_exists" }];
      const u2 = { id: `00000000-0000-4000-8000-${String(++this.n).padStart(12, "0")}`, email: b.email };
      this.users.set(u2.id, u2);
      return [200, u2];
    }
    if (p === "/auth/v1/admin/generate_link") { this.links.add(b.email); return [200, { email_otp: "778899" }]; }
    if (p === "/auth/v1/verify" && b.token === "778899" && this.links.delete(b.email)) return [200, this.session([...this.users.values()].find((x) => x.email === b.email)!)];
    if (p === "/auth/v1/verify") {
      if (b.token !== CODE || b.type !== "email" || !this.mails.includes(b.email)) return [403, { error_code: "otp_expired" }];
      const have = [...this.users.values()].find((x) => x.email === b.email) ?? { id: `00000000-0000-4000-8000-${String(++this.n).padStart(12, "0")}`, email: b.email };
      this.users.set(have.id, have);
      return [200, this.session(have)];
    }
    if (p === "/auth/v1/token") {
      const id = String(b.refresh_token).split(".")[1]?.split("_")[0], have = this.users.get(id ?? "");
      return have && !this.revoked.has(id!) ? [200, this.session(have)] : [400, {}];
    }
    if (p === "/auth/v1/user") {
      const have = this.users.get((h.authorization ?? "").replace("Bearer access.", ""));
      return have && !this.revoked.has(have.id) ? [200, have] : [403, {}];
    }
    if (p.startsWith("/auth/v1/admin/users/")) { const id = p.split("/").pop()!; this.users.delete(id); this.rows.delete(id); return [200, {}]; }
    if (p === "/rest/v1/rpc/members_hit") { const n = (this.hits.get(b.k) ?? 0) + 1; this.hits.set(b.k, n); return [200, n <= b.most]; }
    if (p === "/rest/v1/rpc/usage_add") { if (!this.counting) return [404, {}]; this.counts.push(...b.p_items); return [204, null]; }
    if (p === "/rest/v1/rpc/usage_report") return [200, b.p_code === "A1".repeat(12) ? { days: b.p_days } : null];
    if (p === "/rest/v1/rpc/members_take_tester") {
      const key = `${b.p_code}|${b.p_email}`;
      if (this.testers.has(key)) return [200, "used"];
      if ([...this.testers].filter((x) => x.startsWith(b.p_code)).length >= b.p_max) return [200, "full"];
      this.testers.add(key);
      const end = new Date(this.now()); end.setMonth(end.getMonth() + b.p_months);
      Object.assign(this.rows.get(b.p_user)!, { plan: "tester", status: "tester", access_until: end.toISOString(), renews_at: null, ends_at: null });
      return [200, "ok"];
    }
    if (p === "/rest/v1/members") {
      if (method === "POST") {
        if (!this.rows.has(b.user_id)) this.rows.set(b.user_id, { plan: null, status: "none", access_until: null, renews_at: null, ends_at: null, consent_at: null, synced_at: null, stripe_customer_id: null, stripe_subscription_id: null, ...(this.newsReady ? { news_at: null, news_words: null } : {}), ...b });
        return [201, null];
      }
      const by = (k: "user_id" | "stripe_customer_id") => u.searchParams.get(k)?.replace("eq.", "");
      const row = [...this.rows.values()].find((r) => (by("user_id") ? r.user_id === by("user_id") : r.stripe_customer_id === by("stripe_customer_id")));
      if (method === "GET") return [200, row ? [{ ...row }] : []];
      if (!this.newsReady && "news_at" in b) return [400, { code: "PGRST204" }];
      const at = /lte\."([^"]+)"/.exec(u.searchParams.get("or") ?? "")?.[1];
      if (row && !(at && row.synced_at && row.synced_at > at)) Object.assign(row, b);
      return [204, null];
    }
    return [404, {}];
  }

  private stripe(method: string, u: URL, body: string): [number, unknown] {
    const p = u.pathname.replace("/v1/", ""), q = parse(method === "POST" ? new URLSearchParams(body) : u.searchParams), t = this.things;
    const no: [number, unknown] = [404, { error: { code: "resource_missing" } }];
    const make = (list: Obj[], kind: string, more: object = {}): [number, unknown] => { const o = { id: this.id(kind), ...q, ...more } as Obj; list.push(o); return [200, o]; };
    const some = (l: unknown[]): [number, unknown] => [200, { data: l }];
    const one = (l: Obj[], id: string): [number, unknown] => { const x = l.find((o) => o.id === id); return x ? [200, x] : no; };
    if (p === "prices") return method === "POST" ? make(t.prices, "price", { unit_amount: Number(q.unit_amount) }) : some(t.prices.filter((x) => x.lookup_key === q.lookup_keys[0]).slice(-1));
    if (p === "products") return make(t.products, "prod");
    if (p.startsWith("products/")) return one(t.products, p.split("/")[1]);
    if (p === "customers") return method === "POST" ? make(t.customers, "cus") : some(t.customers.filter((x) => x.email === q.email));
    if (p.startsWith("customers/")) return one(t.customers, p.split("/")[1]);
    if (p === "subscriptions") return some(this.subs.filter((s) => s.customer === q.customer));
    if (p.startsWith("subscriptions/")) { const s = this.subs.find((x) => x.id === p.split("/")[1]); if (!s) return no; s.status = "canceled"; return [200, s]; }
    if (p === "checkout/sessions") return method === "POST" ? (() => { const id = this.id("cs"); return make(t.sessions, "cs", { id, status: "open", url: `${this.payPage}?s=${id}` }); })() : some(t.sessions.filter((s) => s.customer === q.customer && s.status === q.status));
    if (/^checkout\/sessions\/.+\/expire$/.test(p)) { const s = t.sessions.find((x) => x.id === p.split("/")[2])!; s.status = "expired"; return [200, s]; }
    if (p === "billing_portal/configurations") return method === "POST" ? make(t.portals, "bpc") : some(t.portals);
    if (p === "billing_portal/sessions") return [200, { url: `${this.payPage}?portal=${q.flow_data ? "cancel" : "home"}&c=${q.customer}` }];
    return no;
  }

  /** The person pays on Stripe's page. */
  pay(session: string) {
    const s = this.things.sessions.find((x) => x.id === session) as unknown as { status: string; customer: string; line_items: { 0: { price: string } }; subscription_data: { trial_period_days?: string }; };
    const price = this.things.prices.find((x) => x.id === s.line_items[0].price) as unknown as { recurring: { interval: string }; product: string };
    const now = Math.floor(this.now() / 1000), trial = Number(s.subscription_data.trial_period_days ?? 0);
    const end = now + (trial || (price.recurring.interval === "year" ? 365 : 30)) * DAY;
    s.status = "complete";
    const sub = { id: this.id("sub"), status: trial ? "trialing" : "active", created: now, customer: s.customer, cancel_at: null, cancel_at_period_end: false, trial_end: trial ? end : null, items: { data: [{ current_period_start: now, current_period_end: end, price }] } };
    this.subs.push(sub);
    return sub;
  }
}

export const sign = (raw: string, at = Math.floor(Date.now() / 1000), secret = ENV.STRIPE_WEBHOOK_SECRET) => `t=${at},v1=${createHmac("sha256", secret).update(`${at}.${raw}`).digest("hex")}`;
