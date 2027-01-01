/**
 * The members' door: sign in with a code by email, start or stop a membership.
 * It knows an email, a plan, dates and Stripe's ids. The app never sends lessons, answers or progress.
 * Nothing personal is logged.
 */
import { CONSENT, isPlan, NEWS, TESTER, TRIAL_DAYS, type Member, type Prices } from "../../lib/members/plans";
import { isCount } from "../../lib/usage";
import { laws, type LawsEnv } from "./laws";
import { best, idOf, isLive, rowOf, signed, stripe, StripeError, type Fetch } from "./stripe";
import { supabase, SupabaseError, type Row } from "./supabase";

export interface Env extends LawsEnv {
  SUPABASE_URL: string; SUPABASE_SERVICE_KEY: string; STRIPE_SECRET_KEY: string; STRIPE_WEBHOOK_SECRET: string; TESTER_CODE?: string;
  /** "email code": how Apple's and Google's reviewers get in, since they can't read our mail. Remove it and the door is gone. */
  REVIEW_LOGIN?: string;
  /** What a plan costs, in cents. */
  MONTHLY_CENTS?: string; YEARLY_CENTS?: string;
  /** Most sign-in emails in a day, for everyone together: the email service's own limit. */
  CODES_PER_DAY?: string;
}
const ORIGIN = /^(https:\/\/(www\.)?uprootersclub\.com|http:\/\/localhost(:\d+)?|capacitor:\/\/localhost|https:\/\/localhost)$/;
/** The iPhone and Android apps. Stripe opens in the phone's browser and can't return into them, so it ends on our website. */
const IN_APP = ["capacitor://localhost", "https://localhost"];
/** The owner's own tool. It may read the totals, with the code, and nothing else here. */
const STUDIO = "https://aayuvis.github.io";
const SITE = "https://uprootersclub.com";
const EMAIL = /^[^\s@"'<>(),;:\\]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)+$/;
const EVENTS = ["checkout.session.completed", "customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted", "invoice.paid", "invoice.payment_failed"];

/** A plain brake on floods of counts, in this machine's memory for a minute: no address is ever written down. */
let minute = 0;
const seen = new Map<string, number>();
function often(ip: string, now: number, most: number) {
  const m = Math.floor(now / 60_000);
  if (m !== minute || seen.size > 20_000) { minute = m; seen.clear(); }
  const n = (seen.get(ip) ?? 0) + 1;
  seen.set(ip, n);
  return n > most;
}

/** A hard-to-guess address of our own and six digits, or nothing: a badly typed secret opens no door, and never somebody else's. */
export function reviewer(env: Env) {
  const m = /^([a-z0-9-]{8,40}@uprootersclub\.com)[\s,]+(\d{6})$/.exec((env.REVIEW_LOGIN ?? "").trim().toLowerCase());
  return m ? { email: m[1], code: m[2] } : null;
}
const REVIEW_DAYS = 30;

class Say extends Error {
  constructor(public status: number, public error: string) { super(error); }
}
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
/** Emails and addresses are kept in the counters only as a keyed hash. */
async function hash(key: string, text: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(text)));
}

export async function handle(req: Request, env: Env, go: Fetch = (u, i) => fetch(u, i), now = Date.now()): Promise<Response> {
  const path = new URL(req.url).pathname.replace(/\/+$/, "");
  const db = supabase(env.SUPABASE_URL ?? "", env.SUPABASE_SERVICE_KEY ?? "", go);
  const prices: Prices = { yearly: Number(env.YEARLY_CENTS) || 0, monthly: Number(env.MONTHLY_CENTS) || 0 };
  const pay = stripe((env.STRIPE_SECRET_KEY ?? "").trim(), prices, go);

  /** Ask Stripe how things stand and write it down. Every message leads here, so order and repeats don't matter. */
  async function sync(row: Row): Promise<Row> {
    if (!row.stripe_customer_id) return row;
    const at = new Date().toISOString();
    const sub = best(await pay.subs(row.stripe_customer_id));
    const tester = row.status === "tester" && Date.parse(row.access_until ?? "") > now;
    if (!sub || (tester && !isLive(sub))) return row;
    await db.saveSynced(row.user_id, rowOf(sub), at);
    return (await db.row(row.user_id)) ?? row;
  }

  if (path === "/stripe") {
    if (req.method !== "POST") return new Response(null, { status: 405 });
    const raw = await req.text();
    if (raw.length > 1_000_000 || !(await signed(raw, req.headers.get("stripe-signature"), (env.STRIPE_WEBHOOK_SECRET ?? "").trim(), now))) return new Response("bad signature", { status: 400 });
    try {
      const e = JSON.parse(raw) as { type: string; data: { object: { customer?: string | { id: string } | null } } };
      const cus = EVENTS.includes(e.type) ? idOf(e.data?.object?.customer) : null;
      const row = cus ? await db.byCustomer(cus) : null; // not ours, or an account since deleted: nothing to do
      if (row) await sync(row);
      return new Response("ok");
    } catch (e) {
      console.error("stripe message not saved", e instanceof StripeError || e instanceof SupabaseError ? e.message : "error");
      return new Response("try again", { status: 500 }); // Stripe sends it again
    }
  }

  const origin = req.headers.get("origin") ?? "";
  if (!ORIGIN.test(origin) && !(origin === STUDIO && path === "/report")) return new Response(null, { status: 403 });
  const head = { "access-control-allow-origin": origin, vary: "origin", "cache-control": "no-store", "content-type": "application/json" };
  const say = (status: number, body: object) => new Response(JSON.stringify(body), { status, headers: head });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...head, "access-control-allow-headers": "content-type, authorization", "access-control-allow-methods": "POST", "access-control-max-age": "86400" } });
  if (req.method !== "POST") return say(405, { error: "bad" });

  // How much the site is used: totals only (lib/usage.ts). It must never get in the way of signing in, so it stands apart.
  if (path === "/count" || path === "/report") {
    try {
      if (often(req.headers.get("cf-connecting-ip") ?? "none", now, 60)) return say(429, { error: "slow" });
      const text = await req.text();
      if (text.length > 4000) return say(413, { error: "bad" });
      const b = JSON.parse(text) as { items?: unknown; code?: unknown; days?: unknown } | null;
      if (path === "/count") {
        const items = Array.isArray(b?.items) ? b.items.slice(0, 40).filter(isCount) : [];
        if (!items.length) return say(400, { error: "bad" });
        const land = (req as { cf?: { country?: string } }).cf?.country ?? "";
        if (items.some(([k, n]) => k === "visit" && n === "day")) items.push(["land", /^[A-Z]{2}$/.test(land) && land !== "XX" ? land : "other"]);
        await db.count(items);
        return say(200, { ok: true });
      }
      const code = typeof b?.code === "string" ? b.code.trim().toUpperCase().replace(/O/g, "0").replace(/[IL]/g, "1") : "", days = [1, 7, 30, 90].find((d) => d === b?.days) ?? 30;
      const r = /^[0-9A-F]{24}$/.test(code) ? await db.report(code, days) : null;
      return r ? say(200, r) : say(401, { error: "code" });
    } catch (e) {
      const why = e instanceof SupabaseError ? e.message : "error";
      return e instanceof SyntaxError ? say(400, { error: "bad" }) : say(503, { error: e instanceof SupabaseError && e.status === 404 ? "setup" : "down", why });
    }
  }

  try {
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_KEY || !env.STRIPE_SECRET_KEY || !(prices.yearly > 0) || !(prices.monthly > 0)) throw new Say(503, "down");
    if (path === "/plans") return say(200, { prices });
    const text = await req.text();
    if (text.length > 8000) throw new Say(413, "bad");
    let b: Record<string, unknown>;
    try { b = JSON.parse(text || "{}"); } catch { throw new Say(400, "bad"); }
    if (!b || typeof b !== "object" || Array.isArray(b)) throw new Say(400, "bad");
    const str = (k: string) => (typeof b[k] === "string" ? (b[k] as string).trim() : "");
    const limit = async (what: string, who: string, secs: number, most: number) => {
      if (!(await db.hit(`${what}:${who && (await hash(env.SUPABASE_SERVICE_KEY, who))}`, secs, most))) throw new Say(429, "slow");
    };
    const ip = req.headers.get("cf-connecting-ip") ?? "none";
    const email = () => {
      const e = str("email").toLowerCase();
      if (e.length > 254 || !EMAIL.test(e)) throw new Say(400, "email");
      return e;
    };

    if (path === "/code") {
      const e = email();
      await limit("code-ip", ip, 3600, 20);
      if (e === reviewer(env)?.email) return say(200, { ok: true }); // nothing to send
      await limit("code-minute", e, 60, 1);
      await limit("code-email", e, 3600, 5);
      await limit("code-all", "", 86400, Number(env.CODES_PER_DAY) || 90);
      try { await db.sendCode(e); } catch (x) {
        if (x instanceof SupabaseError && x.status === 429) throw new Say(429, "slow");
        if (x instanceof SupabaseError && (x.status === 400 || x.status === 422)) throw new Say(400, "email");
        throw x;
      }
      return say(200, { ok: true }); // the same answer for a new email and a known one
    }

    const yes = () => ({ news_at: new Date(now).toISOString(), news_words: NEWS });
    const signedIn = async (get: () => ReturnType<typeof db.verify>, bad: string, news = false, review = false) => {
      let s;
      try { s = await get(); } catch (x) {
        if (x instanceof SupabaseError && x.status === 429) throw new Say(429, "slow");
        if (x instanceof SupabaseError && x.status < 500) throw new Say(401, bad);
        throw x;
      }
      await db.add(s.user.id, s.user.email.toLowerCase());
      // A yes to news is saved only here, after the code: nobody can say it for someone else’s email. It never stops a sign-in.
      if (news) await db.save(s.user.id, yes()).catch(() => console.error("news not saved"));
      if (review) await db.save(s.user.id, { plan: "tester", status: "tester", access_until: new Date(now + REVIEW_DAYS * 86400_000).toISOString(), renews_at: null, ends_at: null });
      const row = await db.row(s.user.id);
      if (!row) throw new Say(503, "down");
      return say(200, { access: s.access, refresh: s.refresh, expires: s.expires, member: view(row, now) });
    };
    if (path === "/verify") {
      const e = email(), code = str("code");
      if (!/^\d{6}$/.test(code)) throw new Say(400, "code");
      await limit("try-ip", ip, 3600, 40);
      await limit("try-email", e, 900, 8); // six digits can't be guessed in eight tries
      const review = reviewer(env);
      if (review && e === review.email) {
        if ((await hash(review.code, code)) !== (await hash(review.code, review.code))) throw new Say(401, "code");
        return await signedIn(() => db.enter(e), "code", false, true);
      }
      return await signedIn(() => db.verify(e, code), "code", b.news === true);
    }
    if (path === "/refresh") {
      const r = str("refresh");
      if (!r || r.length > 4000) throw new Say(401, "signin");
      return await signedIn(() => db.refresh(r), "signin");
    }

    // From here on, only for someone signed in.
    if (!["/me", "/laws", "/news", "/offer", "/checkout", "/portal", "/delete"].includes(path)) throw new Say(404, "bad");
    const token = /^Bearer ([\w.-]{10,4000})$/.exec(req.headers.get("authorization") ?? "")?.[1];
    if (!token) throw new Say(401, "signin");
    let user: { id: string; email: string };
    try { user = await db.user(token); } catch (x) {
      if (x instanceof SupabaseError && [400, 401, 403, 404].includes(x.status)) throw new Say(401, "signin");
      throw x;
    }
    let row = await db.row(user.id);
    if (!row) { await db.add(user.id, user.email.toLowerCase()); row = await db.row(user.id); }
    if (!row) throw new Say(503, "down");

    if (path === "/me") {
      const late = !!(row.renews_at ?? row.ends_at) && Date.parse((row.renews_at ?? row.ends_at)!) < now && row.status !== "ended"; // a message went missing
      if (row.stripe_customer_id && (b.fresh === true || late)) {
        await limit("fresh", user.id, 3600, 60);
        row = await sync(row);
      }
      return say(200, { member: view(row, now) });
    }

    // The course itself. Nothing of it goes to someone whose membership isn't open.
    if (path === "/laws") {
      if (!view(row, now).open) throw new Say(403, "members");
      await limit("laws", user.id, 3600, 60);
      try { return new Response(await laws(env, go), { headers: { ...head, "content-type": "application/octet-stream" } }); } catch { throw new Say(503, "down"); }
    }

    if (path === "/news") {
      if (typeof b.news !== "boolean") throw new Say(400, "bad");
      await limit("news", user.id, 3600, 30);
      await db.save(user.id, b.news ? yes() : { news_at: null, news_words: null });
      return say(200, { member: view((await db.row(user.id))!, now) });
    }

    const isTester = async (code: string) => {
      const real = (env.TESTER_CODE ?? "").trim().toUpperCase();
      if (real.length < 8) return false; // not set, or short enough to guess
      return (await hash(real, code)) === (await hash(real, real));
    };
    if (path === "/offer") {
      const code = str("code").toUpperCase().slice(0, 60);
      await limit("offer", user.id, 3600, 12);
      if (await isTester(code)) return say(200, { kind: "tester", months: TESTER.months });
      throw new Say(404, "offer");
    }

    if (path === "/checkout") {
      await limit("checkout", user.id, 3600, 12);
      const code = str("code").toUpperCase().slice(0, 60);
      const open = view(row, now);
      if (code && (await isTester(code))) {
        if (open.open) throw new Say(409, "already");
        const r = await db.tester({ p_user: user.id, p_code: await hash("tester", code), p_email: await hash(code, user.email.toLowerCase()), p_max: TESTER.max, p_months: TESTER.months });
        if (r !== "ok") throw new Say(409, r === "full" ? "full" : "used");
        return say(200, { member: view((await db.row(user.id))!, now) });
      }
      if (!isPlan(b.plan)) throw new Say(400, "bad");
      if (b.consent !== CONSENT) throw new Say(400, "consent");
      const cus = await pay.customer(row.stripe_customer_id, row.email, user.id);
      if (cus !== row.stripe_customer_id) await db.save(user.id, { stripe_customer_id: cus });
      row = { ...row, stripe_customer_id: cus };
      const had = await pay.subs(cus);
      if (had.some(isLive)) { await sync(row); throw new Say(409, "already"); }
      const trial = !had.length;
      if (b.trial !== trial || b.cents !== prices[b.plan]) return say(409, { error: "changed", trial, prices }); // the page promised something else: show the true dates first
      if (code) throw new Say(404, "offer");
      await pay.closeOpen(cus);
      const consentAt = new Date(now).toISOString();
      const url = await pay.checkout({ customer: cus, userId: user.id, plan: b.plan, trialDays: trial ? TRIAL_DAYS : 0, ...(IN_APP.includes(origin) ? { origin: SITE, app: true } : { origin }), consentAt, consent: CONSENT, now });
      await db.save(user.id, { consent_at: consentAt });
      return say(200, { url });
    }

    if (path === "/portal") {
      if (!row.stripe_customer_id) throw new Say(404, "none");
      await limit("portal", user.id, 3600, 20);
      const cancel = b.to === "cancel" && row.stripe_subscription_id && ["trialing", "active", "past_due"].includes(row.status) && !row.ends_at ? row.stripe_subscription_id : null;
      return say(200, { url: await pay.portal(row.stripe_customer_id, IN_APP.includes(origin) ? `${SITE}/join/?app=done` : `${origin}/me/?member=1`, cancel) });
    }

    // /delete: stop the payments first. If that fails the account stays, so nobody is charged for one they can't open.
    if (b.sure !== true) throw new Say(400, "bad");
    if (row.stripe_customer_id) {
      await pay.closeOpen(row.stripe_customer_id).catch((x) => { if (!(x instanceof StripeError) || x.code !== "resource_missing") throw x; });
      for (const s of await pay.subs(row.stripe_customer_id)) if (isLive(s) || s.status === "unpaid" || s.status === "incomplete") await pay.stop(s.id);
    }
    await db.remove(user.id); // its row goes with it
    return say(200, { ok: true });
  } catch (e) {
    if (e instanceof Say) return say(e.status, { error: e.error });
    const why = e instanceof StripeError || e instanceof SupabaseError ? e.message : "error"; // which service and its status, nothing about the person
    console.error(path, why);
    return say(503, { error: "down", why });
  }
}

export function view(r: Row, now: number): Member {
  const open = !!r.access_until && Date.parse(r.access_until) > now;
  const status = (!open && ["trialing", "active", "past_due", "tester"].includes(r.status) ? "ended" : r.status) as Member["status"];
  return { email: r.email, plan: r.plan as Member["plan"], status, open, until: r.access_until, renews: r.renews_at, ends: r.ends_at, trial: !r.stripe_subscription_id, news: r.news_at === undefined ? null : !!r.news_at };
}
