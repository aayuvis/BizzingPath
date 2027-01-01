import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import { handle } from "../../server/members/handler";
import { best, rowOf, signed, type Sub } from "../../server/members/stripe";
import { CONSENT, NEWS, type Member } from "../../lib/members/plans";
import { CODE, ENV, Fake, sign } from "../members/fake";

const DAY = 86400_000, NOW = Date.parse("2027-01-05T12:00:00Z"), HOME = "https://uprootersclub.com";
let f: Fake, now: number;
beforeEach(() => { f = new Fake(); now = NOW; f.now = () => now; });

type Out = { member: Member; access: string; refresh: string; url: string; error: string; trial: boolean; ok: boolean; kind: string };
async function ask(path: string, body: object = {}, o: { token?: string; origin?: string | null; ip?: string; env?: object } = {}) {
  const headers: Record<string, string> = { "cf-connecting-ip": o.ip ?? "1.1.1.1" };
  if (o.origin !== null) headers.origin = o.origin ?? HOME;
  if (o.token) headers.authorization = `Bearer ${o.token}`;
  const r = await handle(new Request(`https://w.test${path}`, { method: "POST", headers, body: JSON.stringify(body) }), { ...ENV, ...o.env }, f.fetch, now);
  return { status: r.status, head: r.headers, ...(JSON.parse((await r.text()) || "{}") as Out) };
}
async function join(email = "ana@example.com", ip = "1.1.1.1") {
  expect((await ask("/code", { email }, { ip })).status).toBe(200);
  const r = await ask("/verify", { email, code: CODE }, { ip });
  expect(r.status).toBe(200);
  return r.access;
}
const buy = (token: string, more: object = {}) => ask("/checkout", { plan: "yearly", consent: CONSENT, trial: true, cents: "plan" in more && more.plan === "monthly" ? 690 : 6900, ...more }, { token });
async function hook(type: string, object: object, o: { sig?: string; env?: object } = {}) {
  const raw = JSON.stringify({ type, data: { object } });
  return (await handle(new Request("https://w.test/stripe", { method: "POST", body: raw, headers: { "stripe-signature": o.sig ?? sign(raw, now / 1000) } }), { ...ENV, ...o.env }, f.fetch, now)).status;
}
const session = (url: string) => new URL(url).searchParams.get("s")!;
async function member(more: object = {}, email?: string) {
  const token = await join(email);
  const r = await buy(token, more);
  expect(r.status, r.error).toBe(200);
  const sub = f.pay(session(r.url));
  expect(await hook("checkout.session.completed", { customer: sub.customer })).toBe(200);
  return { token, sub };
}
const me = async (token: string, b = {}) => (await ask("/me", b, { token })).member;

describe("members: the door", () => {
  it("answers only the app's own pages", async () => {
    for (const origin of [null, "https://evil.com", "https://uprootersclub.com.evil.com", "http://uprootersclub.com", "http://localhost.evil.com"]) expect((await ask("/me", {}, { origin })).status, String(origin)).toBe(403);
    expect((await ask("/me", {}, { origin: "http://localhost:3100" })).head.get("access-control-allow-origin")).toBe("http://localhost:3100");
  });
  it("needs a real sign-in for everything that belongs to someone", async () => {
    for (const p of ["/me", "/news", "/offer", "/checkout", "/portal", "/delete"]) for (const token of [undefined, "access.someoneelse"]) expect((await ask(p, { sure: true }, { token })).status, p).toBe(401);
    expect(f.log.some((l) => l.url.includes("api.stripe.com"))).toBe(false);
  });
  it("sends a code, refuses a wrong one, and says nothing about who is known", async () => {
    for (const email of ["", "nope", "a@b", "a b@c.com", "x".repeat(260) + "@a.com"]) expect((await ask("/code", { email })).error, email).toBe("email");
    const a = await ask("/code", { email: " Ana@Example.com " });
    expect(f.mails).toEqual(["ana@example.com"]);
    expect((await ask("/verify", { email: "ana@example.com", code: "000000" })).error).toBe("code");
    expect((await ask("/verify", { email: "ana@example.com", code: "12345" })).status).toBe(400);
    const v = await ask("/verify", { email: "ana@example.com", code: CODE });
    expect(v.member).toMatchObject({ status: "none", open: false, trial: true });
    now += 2 * 60_000; f.hits.clear();
    const b = await ask("/code", { email: "ana@example.com" });
    expect([a.status, a.ok]).toEqual([b.status, b.ok]);
  });
  it("news by email: only a real yes, only after the code, and off again just as easily", async () => {
    await ask("/code", { email: "ana@example.com", news: true });
    expect((await ask("/verify", { email: "ana@example.com", code: "000000", news: true })).error).toBe("code");
    expect(f.rows.size).toBe(0);
    const row = () => [...f.rows.values()][0];
    for (const news of [undefined, false, "true", 1]) expect((await ask("/verify", { email: "ana@example.com", code: CODE, news })).member.news, String(news)).toBe(false);
    const v = await ask("/verify", { email: "ana@example.com", code: CODE, news: true });
    expect(v.member.news).toBe(true); expect(row()).toMatchObject({ news_at: new Date(NOW).toISOString(), news_words: NEWS });
    expect((await ask("/verify", { email: "ana@example.com", code: CODE })).member.news).toBe(true); // signing in again is not a no
    expect((await ask("/news", { news: false }, { token: v.access })).member.news).toBe(false); expect(row()).toMatchObject({ news_at: null, news_words: null });
    expect((await ask("/news", { news: true }, { token: v.access })).member.news).toBe(true);
    expect((await ask("/news", { news: "yes" }, { token: v.access })).status).toBe(400);
  });
  it("signing in works before the news column is there, and nothing is claimed", async () => {
    f.newsReady = false; await ask("/code", { email: "ana@example.com" });
    const v = await ask("/verify", { email: "ana@example.com", code: CODE, news: true });
    expect([v.status, v.member.news]).toEqual([200, null]);
  });
  it("stops floods: one a minute, five an hour for an email, twenty for an address, ninety a day for all", async () => {
    expect((await ask("/code", { email: "a@a.com" })).status).toBe(200);
    expect((await ask("/code", { email: "a@a.com" })).error).toBe("slow");
    const forget = (k: string) => [...f.hits.keys()].filter((x) => x.startsWith(k)).forEach((x) => f.hits.delete(x));
    for (let i = 0; i < 4; i++) { forget("code-minute"); expect((await ask("/code", { email: "a@a.com" })).status).toBe(200); }
    forget("code-minute"); expect((await ask("/code", { email: "a@a.com" })).error).toBe("slow");
    f = new Fake();
    let sent = 0;
    for (let i = 0; i < 25; i++) sent += (await ask("/code", { email: `p${i}@a.com` })).status === 200 ? 1 : 0;
    expect(sent).toBe(20);
    f = new Fake(); sent = 0;
    for (let i = 0; i < 100; i++) sent += (await ask("/code", { email: `p${i}@a.com` }, { ip: `2.2.2.${i}` })).status === 200 ? 1 : 0;
    expect(sent).toBe(90);
  });
  it("a code can't be guessed: eight tries for an email", async () => {
    await ask("/code", { email: "a@a.com" });
    for (let i = 0; i < 8; i++) expect((await ask("/verify", { email: "a@a.com", code: "000000" }, { ip: `3.3.3.${i}` })).error).toBe("code");
    expect((await ask("/verify", { email: "a@a.com", code: CODE }, { ip: "3.3.3.9" })).error).toBe("slow");
  });
  it("counters hold no email or address", async () => {
    await join("ana@example.com", "9.8.7.6");
    expect([...f.hits.keys()].join()).not.toMatch(/ana|example|9\.8/);
  });
  it("refreshes a sign-in, and never signs someone out because a server is down", async () => {
    await ask("/code", { email: "a@a.com" });
    const v = await ask("/verify", { email: "a@a.com", code: CODE });
    expect((await ask("/refresh", { refresh: v.refresh })).member.email).toBe("a@a.com");
    expect((await ask("/refresh", { refresh: "junk" })).status).toBe(401);
    f.broken = "/auth/v1/";
    expect((await ask("/refresh", { refresh: v.refresh })).status).toBe(503);
    expect((await ask("/me", {}, { token: v.access })).status).toBe(503);
  });
  it("with no secrets set it says so and asks nobody", async () => {
    expect((await ask("/code", { email: "a@a.com" }, { env: { SUPABASE_URL: "" } })).status).toBe(503);
    expect(f.log).toEqual([]);
  });
});

describe("members: paying", () => {
  it("seven days free, card first, then the plan's price; the product and prices make themselves once", async () => {
    const { token } = await member();
    const s = new URLSearchParams(f.log.find((l) => l.method === "POST" && l.url.endsWith("/checkout/sessions"))!.body);
    expect(s.get("mode")).toBe("subscription");
    expect(s.get("payment_method_collection")).toBe("always");
    expect(s.get("subscription_data[trial_period_days]")).toBe("7");
    expect(s.get("subscription_data[metadata][consent]")).toBe(CONSENT);
    expect(s.get("success_url")).toBe(`${HOME}/join/?paid=1`);
    const m = await me(token);
    expect(m).toMatchObject({ plan: "yearly", status: "trialing", open: true, trial: false, ends: null });
    expect(m.renews).toBe(new Date(NOW + 7 * DAY).toISOString());
    const t2 = await join("bo@example.com");
    expect((await buy(t2)).status).toBe(200);
    expect((await buy(t2, { plan: "monthly" })).status).toBe(200);
    expect(f.things.prices.map((p) => [p.lookup_key, p.unit_amount])).toEqual([["uprooters_yearly", 6900], ["uprooters_monthly", 690]]);
    expect(f.things.products).toHaveLength(1);
    expect(f.log.filter((l) => l.url.includes("api.stripe.com")).every((l) => l.headers["stripe-version"])).toBe(true);
  });
  it("no yes to renewal, no payment page", async () => {
    const token = await join();
    for (const consent of [undefined, true, "old"]) expect((await buy(token, { consent })).error).toBe("consent");
    expect((await buy(token, { plan: "free" })).status).toBe(400);
    expect(f.things.sessions).toEqual([]);
  });
  it("one free week each, even after deleting the account, and the page is told before anyone pays", async () => {
    const { token, sub } = await member();
    expect((await buy(token)).error).toBe("already");
    expect((await ask("/delete", { sure: true }, { token })).ok).toBe(true);
    expect(sub.status).toBe("canceled");
    expect(f.rows.size).toBe(0);
    f.hits.clear();
    const again = await join();
    const r = await buy(again);
    expect([r.status, r.error, r.trial]).toEqual([409, "changed", false]);
    const ok = await buy(again, { trial: false });
    expect(f.things.sessions.find((s) => s.id === session(ok.url))).not.toHaveProperty("subscription_data.trial_period_days");
  });
  it("the price shown is the price charged, and a new one in the settings is followed", async () => {
    const token = await join();
    expect(await ask("/plans")).toMatchObject({ prices: { yearly: 6900, monthly: 690 } });
    expect(await buy(token, { cents: 100 })).toMatchObject({ error: "changed", prices: { yearly: 6900 } });
    await buy(token);
    const up = await ask("/checkout", { plan: "yearly", consent: CONSENT, trial: true, cents: 12900 }, { token, env: { YEARLY_CENTS: "12900" } });
    expect(up.status).toBe(200);
    expect(f.things.prices.map((p) => p.unit_amount)).toEqual([6900, 12900]);
    expect((await ask("/plans", {}, { env: { YEARLY_CENTS: "" } })).status).toBe(503);
  });
  it("an older payment page is closed when a new one opens", async () => {
    const token = await join();
    const a = await buy(token), b = await buy(token, { plan: "monthly" });
    expect(f.things.sessions.map((s) => [s.id, s.status])).toEqual([[session(a.url), "expired"], [session(b.url), "open"]]);
  });
  it("moving from test keys to real ones: a customer Stripe doesn't know is made again", async () => {
    const token = await join();
    await buy(token);
    f.things.customers = []; f.things.sessions = [];
    expect((await buy(token)).status).toBe(200);
    expect([...f.rows.values()][0].stripe_customer_id).toBe(f.things.customers[0].id);
  });
});

describe("members: the tester code", () => {
  it("there is no discount: any other code is refused and Stripe is never asked", async () => {
    const token = await join();
    for (const code of ["FIRST100", "HIVE50"]) {
      expect((await ask("/offer", { code }, { token })).error).toBe("offer");
      expect((await buy(token, { code })).error).toBe("offer");
    }
    expect(f.things.sessions).toEqual([]);
    expect(f.log.some((l) => /coupon|promotion/.test(l.url))).toBe(false);
  });
  it("a tester gets three months, no card, and it simply ends", async () => {
    const token = await join();
    expect((await ask("/offer", { code: "green-door-77" }, { token })).kind).toBe("tester");
    const r = await ask("/checkout", { code: "green-door-77" }, { token });
    expect(r.member).toMatchObject({ plan: "tester", open: true, renews: null, until: "2027-04-05T12:00:00.000Z" });
    expect(f.log.some((l) => l.url.includes("api.stripe.com"))).toBe(false);
    now = Date.parse("2027-04-05T12:00:01Z");
    expect(await me(token)).toMatchObject({ open: false, status: "ended" });
    expect((await ask("/checkout", { code: "GREEN-DOOR-77" }, { token })).error).toBe("used");
    expect((await buy(token)).status).toBe(200);
  });
  it("25 testers at most, and one each even with a new account", async () => {
    const first = await join("t0@a.com");
    await ask("/checkout", { code: "GREEN-DOOR-77" }, { token: first });
    await ask("/delete", { sure: true }, { token: first });
    f.hits.clear();
    expect((await ask("/checkout", { code: "GREEN-DOOR-77" }, { token: await join("t0@a.com") })).error).toBe("used");
    for (let i = 1; i < 25; i++) expect((await ask("/checkout", { code: "GREEN-DOOR-77" }, { token: await join(`t${i}@a.com`, `1.1.1.${i}`) })).status).toBe(200);
    expect((await ask("/checkout", { code: "GREEN-DOOR-77" }, { token: await join("t99@a.com", "4.4.4.4") })).error).toBe("full");
  });
  it("an unset or short tester code opens nothing, and guessing is slowed", async () => {
    const token = await join();
    for (const TESTER_CODE of [undefined, "", "ABC"]) expect((await ask("/offer", { code: TESTER_CODE ?? "" }, { token, env: { TESTER_CODE } })).status).toBe(404);
    for (let i = 0; i < 12; i++) await ask("/offer", { code: `X${i}` }, { token });
    expect((await ask("/offer", { code: "GREEN-DOOR-77" }, { token })).error).toBe("slow");
  });
  it("the tester code is nowhere in the public files", () => {
    for (const p of ["server/members/README.md", "server/members/wrangler.toml", "lib/members/plans.ts"]) expect(readFileSync(p, "utf8"), p).not.toMatch(/TESTER_CODE\s*=\s*\S/);
  });
});

describe("members: the stores' reviewers", () => {
  const email = "maple-harbor@uprootersclub.com", env = { REVIEW_LOGIN: `${email} 314159` };
  it("signs them in with a fixed code, sends no email and opens the lessons for 30 days", async () => {
    expect((await ask("/code", { email }, { env })).ok).toBe(true);
    expect(f.mails).toEqual([]);
    expect((await ask("/verify", { email, code: "000000" }, { env })).error).toBe("code");
    expect(f.users.size).toBe(0);
    const a = await ask("/verify", { email: ` ${email.toUpperCase()}`, code: "314159" }, { env });
    expect(a.member).toMatchObject({ email, status: "tester", open: true, until: new Date(NOW + 30 * DAY).toISOString() });
    expect((await me(a.access)).open).toBe(true);
    now += 31 * DAY; f.hits.clear();
    expect((await me(a.access)).open).toBe(false);
    expect((await ask("/verify", { email, code: "314159" }, { env })).member.open).toBe(true); // a second review, much later
  });
  it("they can delete the account, and come back", async () => {
    const a = await ask("/verify", { email, code: "314159" }, { env });
    expect((await ask("/delete", { sure: true }, { token: a.access })).status).toBe(200);
    expect(f.users.size).toBe(0);
    expect((await ask("/verify", { email, code: "314159" }, { env })).member.open).toBe(true);
  });
  it("is no door without the secret, with a careless one, or for anyone else", async () => {
    for (const REVIEW_LOGIN of [undefined, "", "314159", "review@uprootersclub.com 314159", `${email} 3141`, "ana.example@gmail.com 314159", "maple-harbor@uprootersclub.com.evil.com 314159"]) {
      f.hits.clear();
      for (const e of [email, "ana.example@gmail.com"]) expect((await ask("/verify", { email: e, code: "314159" }, { env: { REVIEW_LOGIN } })).status, String(REVIEW_LOGIN)).toBe(401);
    }
    f.hits.clear();
    expect((await ask("/verify", { email: "ana@example.com", code: "314159" }, { env })).status).toBe(401);
    for (let i = 0; i < 8; i++) await ask("/verify", { email, code: "000000" }, { env });
    expect((await ask("/verify", { email, code: "314159" }, { env })).error).toBe("slow"); // guessing is slowed here too
  });
});

describe("members: messages from Stripe", () => {
  it("only signed ones, and not old ones", async () => {
    const raw = '{"a":1}', t = NOW / 1000;
    expect(await signed(raw, sign(raw, t), ENV.STRIPE_WEBHOOK_SECRET, NOW)).toBe(true);
    expect(await signed(raw, `${sign(raw, t, "whsec_old")},${sign(raw, t).split(",")[1]}`, ENV.STRIPE_WEBHOOK_SECRET, NOW)).toBe(true);
    for (const [r, h, s] of [[raw + " ", sign(raw, t), ENV.STRIPE_WEBHOOK_SECRET], [raw, sign(raw, t, "other"), ENV.STRIPE_WEBHOOK_SECRET], [raw, sign(raw, t - 301), ENV.STRIPE_WEBHOOK_SECRET], [raw, null, ENV.STRIPE_WEBHOOK_SECRET], [raw, `t=${t}`, ENV.STRIPE_WEBHOOK_SECRET], [raw, sign(raw, t, ""), ""]] as const) expect(await signed(r, h, s, NOW)).toBe(false);
    expect(await hook("invoice.paid", { customer: "c" }, { sig: "t=1,v1=00" })).toBe(400);
  });
  it("order and repeats don't matter: Stripe is asked how things stand now", async () => {
    const { token, sub } = await member();
    sub.status = "canceled";
    await hook("customer.subscription.deleted", { customer: sub.customer, status: "canceled" });
    for (const type of ["customer.subscription.created", "invoice.paid", "customer.subscription.created"]) expect(await hook(type, { customer: sub.customer, status: "trialing" })).toBe(200);
    expect(await me(token)).toMatchObject({ open: false, status: "ended" });
  });
  it("an answer that arrives late can't undo a newer one", async () => {
    const { token, sub } = await member();
    const row = f.rows.get([...f.rows.keys()][0])!;
    row.synced_at = "2099-01-01T00:00:00.000Z";
    sub.status = "canceled";
    await hook("customer.subscription.updated", { customer: sub.customer });
    expect((await me(token)).open).toBe(true);
  });
  it("cancelled: open until its last day. Failed card: a week to fix it", async () => {
    const { token, sub } = await member();
    sub.cancel_at_period_end = true;
    await hook("customer.subscription.updated", { customer: sub.customer });
    expect(await me(token)).toMatchObject({ open: true, renews: null, ends: new Date(NOW + 7 * DAY).toISOString() });
    sub.cancel_at_period_end = false; sub.status = "past_due";
    Object.assign(sub.items.data[0], { current_period_start: now / 1000 + 7 * 86400, current_period_end: now / 1000 + 372 * 86400 });
    now += 8 * DAY;
    await hook("invoice.payment_failed", { customer: sub.customer });
    expect(await me(token)).toMatchObject({ open: true, status: "past_due" });
    now += 7 * DAY;
    expect((await me(token)).open).toBe(false);
  });
  it("a message that never came: asked again when the date passes, and the app can ask", async () => {
    const token = await join();
    const sub = f.pay(session((await buy(token)).url));
    expect((await me(token)).open).toBe(false);
    expect((await me(token, { fresh: true })).open).toBe(true);
    const i = sub.items.data[0];
    Object.assign(sub, { status: "active" }); Object.assign(i, { current_period_start: i.current_period_end, current_period_end: i.current_period_end + 365 * 86400 });
    now += 8 * DAY;
    expect(await me(token)).toMatchObject({ open: true, status: "active" });
  });
  it("another product's customer or subscription changes nothing; our own trouble makes Stripe try again", async () => {
    const { token, sub } = await member();
    expect(await hook("invoice.paid", { customer: "cus_hive" })).toBe(200);
    f.subs.push({ ...sub, id: "hive", status: "active", created: sub.created + 9, items: { data: [{ ...sub.items.data[0], price: { product: "hive", recurring: { interval: "month" } } }] } });
    await hook("customer.subscription.created", { customer: sub.customer });
    expect((await me(token)).plan).toBe("yearly");
    f.broken = "api.stripe.com";
    expect(await hook("invoice.paid", { customer: sub.customer })).toBe(500);
  });
  it("a live subscription counts before a newer ended one", () => {
    const s = (id: string, status: string, created: number) => ({ id, status, created }) as Sub;
    expect(best([s("new", "canceled", 9), s("old", "active", 1)])!.id).toBe("old");
    expect(rowOf({ ...s("x", "unpaid", 1), cancel_at: null, cancel_at_period_end: false, items: { data: [{ current_period_start: 0, current_period_end: 0, price: { recurring: { interval: "year" } } }] } } as Sub).access_until).toBeNull();
  });
});

describe("members: leaving", () => {
  it("cancel opens Stripe's own cancel page; the card page is one portal, made once", async () => {
    const { token } = await member();
    expect((await ask("/portal", { to: "cancel" }, { token })).url).toContain("portal=cancel");
    expect((await ask("/portal", {}, { token })).url).toContain("portal=home");
    expect(f.things.portals).toHaveLength(1);
    expect((await ask("/portal", {}, { token: await join("bo@example.com") })).status).toBe(404);
  });
  it("delete stops the payments first; if Stripe is down the account stays", async () => {
    const { token, sub } = await member();
    expect((await ask("/delete", {}, { token })).status).toBe(400);
    f.broken = "/subscriptions/";
    expect((await ask("/delete", { sure: true }, { token })).status).toBe(503);
    expect(f.rows.size).toBe(1);
    f.broken = "";
    expect((await ask("/delete", { sure: true }, { token })).ok).toBe(true);
    expect([sub.status, f.rows.size, f.users.size]).toEqual(["canceled", 0, 0]);
    expect(await hook("customer.subscription.deleted", { customer: sub.customer })).toBe(200);
  });
});
