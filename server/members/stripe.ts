/**
 * The one place that talks to Stripe: plain fetch, one pinned API version.
 * Products, prices, the FIRST100 code and the portal are made here the first time they are needed.
 */
import { FIRST, isPlan, PLANS, SELLER, type Plan, type Prices } from "../../lib/members/plans";

export const API_VERSION = "2026-12-16.endive";
const PRODUCT = "uprooters_club";
const COUPON = "uprooters_first100";
const APP = "uprooters";

export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;
type Json = Record<string, unknown>;
export class StripeError extends Error {
  constructor(public status: number, public code: string) { super(`stripe ${status} ${code}`); }
}
const missing = (e: unknown) => e instanceof StripeError && (e.status === 404 || e.code === "resource_missing");

/** { a: { b: [1] } } → a[b][0]=1 */
export function form(o: object, at = "", out = new URLSearchParams()): URLSearchParams {
  for (const [k, v] of Object.entries(o)) {
    if (v === undefined || v === null) continue;
    const key = at ? `${at}[${k}]` : k;
    if (typeof v === "object") form(v, key, out);
    else out.append(key, String(v));
  }
  return out;
}

export interface Sub {
  id: string; status: string; created: number; customer: string | { id: string };
  cancel_at: number | null; cancel_at_period_end: boolean; trial_end: number | null;
  items: { data: { current_period_start: number; current_period_end: number; price: { product: string | { id: string }; recurring: { interval: string } | null } }[] };
}
const LIVE = ["trialing", "active", "past_due"];
export const isLive = (s: Sub) => LIVE.includes(s.status);
export const idOf = (x: string | { id: string } | null | undefined) => (typeof x === "string" ? x : (x?.id ?? null));

export function stripe(key: string, prices: Prices, go: Fetch) {
  async function call<T = Json>(method: "GET" | "POST" | "DELETE", path: string, body: object = {}, once?: string): Promise<T> {
    const q = form(body).toString();
    const r = await go(`https://api.stripe.com/v1/${path}${method !== "POST" && q ? `?${q}` : ""}`, {
      method,
      headers: { authorization: `Bearer ${key}`, "stripe-version": API_VERSION, ...(method === "POST" ? { "content-type": "application/x-www-form-urlencoded" } : {}), ...(once ? { "idempotency-key": once } : {}) },
      ...(method === "POST" ? { body: q } : {}),
    });
    const j = (await r.json().catch(() => ({}))) as { error?: { code?: string; type?: string } };
    if (!r.ok) throw new StripeError(r.status, j.error?.code ?? j.error?.type ?? "unknown");
    return j as T;
  }
  const list = async <T>(path: string, body: object) => (await call<{ data: T[] }>("GET", path, { limit: 100, ...body })).data;
  const getOr = async (path: string, make: () => Promise<unknown>) => { try { await call("GET", path); } catch (e) { if (!missing(e)) throw e; await make(); } };

  /** The price for a plan. A new amount in the settings makes a new price; members on the old one keep it. */
  async function price(plan: Plan): Promise<string> {
    const p = PLANS[plan], cents = prices[plan], lookup = `uprooters_${plan}`;
    const have = (await list<{ id: string; unit_amount: number; currency: string; recurring: { interval: string } }>("prices", { lookup_keys: [lookup], active: true }))[0];
    if (have && have.unit_amount === cents && have.currency === "usd" && have.recurring?.interval === p.interval) return have.id;
    await getOr(`products/${PRODUCT}`, () => call("POST", "products", { id: PRODUCT, name: "Uprooters Club", metadata: { app: APP } }));
    const made = await call<{ id: string }>("POST", "prices", { product: PRODUCT, currency: "usd", unit_amount: cents, recurring: { interval: p.interval }, lookup_key: lookup, transfer_lookup_key: true }, `price-${plan}-${cents}-${have?.id ?? "new"}`);
    return made.id;
  }

  /** The id of a Stripe code that can still be used, or null. Only our own coupon counts: the account sells other things too. */
  async function promo(code: string): Promise<{ id: string; percent: number; months: number } | null> {
    type Promo = { id: string; code: string; active: boolean; promotion: { coupon: string | { id: string } } };
    if (code !== FIRST.code) return null;
    let p: Promo | undefined = (await list<Promo>("promotion_codes", { code }))[0];
    if (!p) {
      await getOr(`products/${PRODUCT}`, () => call("POST", "products", { id: PRODUCT, name: "Uprooters Club", metadata: { app: APP } }));
      await getOr(`coupons/${COUPON}`, () => call("POST", "coupons", { id: COUPON, name: "First 100 members", percent_off: FIRST.percent, duration: "repeating", duration_in_months: FIRST.months, max_redemptions: FIRST.max, applies_to: { products: [PRODUCT] } }));
      p = await call<Promo>("POST", "promotion_codes", { code, promotion: { type: "coupon", coupon: COUPON }, max_redemptions: FIRST.max }, "promo-first100");
    }
    return p.active && idOf(p.promotion.coupon) === COUPON ? { id: p.id, percent: FIRST.percent, months: FIRST.months } : null;
  }

  /** Every subscription to this app, never another product's. */
  async function subs(customer: string): Promise<Sub[]> {
    try {
      return (await list<Sub>("subscriptions", { customer, status: "all" })).filter((s) => s.items.data.some((i) => idOf(i.price.product) === PRODUCT));
    } catch (e) {
      if (missing(e)) return [];
      throw e;
    }
  }

  /** Their Stripe customer: the saved one, one from an account they deleted, or a new one. */
  async function customer(saved: string | null, email: string, userId: string): Promise<string> {
    if (saved) {
      try {
        const c = await call<{ id: string; deleted?: boolean }>("GET", `customers/${saved}`);
        if (!c.deleted) return c.id;
      } catch (e) { if (!missing(e)) throw e; }
    }
    const old = (await list<{ id: string; metadata?: { app?: string } }>("customers", { email })).find((c) => c.metadata?.app === APP);
    if (old) return old.id;
    return (await call<{ id: string }>("POST", "customers", { email, metadata: { app: APP, user_id: userId } }, saved ? undefined : `customer-${userId}`)).id;
  }

  /** Close checkout pages left open, so nobody pays twice. */
  async function closeOpen(cus: string) {
    for (const s of await list<{ id: string; metadata?: { app?: string } }>("checkout/sessions", { customer: cus, status: "open" }))
      if (s.metadata?.app === APP) await call("POST", `checkout/sessions/${s.id}/expire`).catch((e) => { if (!(e instanceof StripeError) || e.status >= 500) throw e; });
  }

  async function checkout(o: { customer: string; userId: string; plan: Plan; trialDays: number; promo?: string; origin: string; app?: boolean; consentAt: string; consent: string; now: number }): Promise<string> {
    const s = await call<{ url: string }>("POST", "checkout/sessions", {
      mode: "subscription",
      customer: o.customer,
      client_reference_id: o.userId,
      line_items: [{ price: await price(o.plan), quantity: 1 }],
      payment_method_collection: "always",
      subscription_data: { ...(o.trialDays ? { trial_period_days: o.trialDays } : {}), metadata: { app: APP, consent_at: o.consentAt, consent: o.consent } },
      ...(o.promo ? { discounts: [{ promotion_code: o.promo }] } : {}),
      metadata: { app: APP },
      expires_at: Math.floor(o.now / 1000) + 3600, // the date shown for the first payment stays true
      success_url: `${o.origin}/join/?${o.app ? "app=paid" : "paid=1"}`,
      cancel_url: `${o.origin}/join/?${o.app ? "app=back" : "back=1"}`,
    });
    return s.url;
  }

  async function portal(cus: string, back: string, cancel: string | null): Promise<string> {
    const conf = (await list<{ id: string; metadata?: { app?: string } }>("billing_portal/configurations", { active: true })).find((c) => c.metadata?.app === APP)
      ?? (await call<{ id: string }>("POST", "billing_portal/configurations", {
        business_profile: { headline: `Uprooters Club, sold by ${SELLER}`, privacy_policy_url: "https://uprootersclub.com/privacy/", terms_of_service_url: "https://uprootersclub.com/terms/" },
        features: { invoice_history: { enabled: true }, payment_method_update: { enabled: true }, subscription_cancel: { enabled: true, mode: "at_period_end" } },
        metadata: { app: APP },
      }, "portal-1"));
    const s = await call<{ url: string }>("POST", "billing_portal/sessions", {
      customer: cus, configuration: conf.id, return_url: back,
      ...(cancel ? { flow_data: { type: "subscription_cancel", subscription_cancel: { subscription: cancel }, after_completion: { type: "redirect", redirect: { return_url: back } } } } : {}),
    });
    return s.url;
  }

  const stop = (id: string) => call("DELETE", `subscriptions/${id}`);
  return { promo, subs, customer, closeOpen, checkout, portal, stop };
}

const DAY = 86400_000;
const iso = (s: number) => new Date(s * 1000).toISOString();
/** What one subscription means for the member's row. */
export function rowOf(s: Sub) {
  const item = s.items.data[0], end = item.current_period_end;
  const live = isLive(s);
  const cancel = s.cancel_at ?? (s.cancel_at_period_end ? end : null);
  const interval = item.price.recurring?.interval;
  const plan = Object.entries(PLANS).find(([, p]) => p.interval === interval)?.[0];
  return {
    plan: isPlan(plan) ? plan : null,
    status: live ? s.status : s.status === "incomplete" ? "none" : "ended",
    // Two days for a slow message from Stripe; a failed card has a week to be fixed; a cancelled one stops on its day.
    access_until: !live ? null : s.status === "past_due" ? new Date(item.current_period_start * 1000 + 7 * DAY).toISOString() : cancel ? iso(cancel) : new Date(end * 1000 + 2 * DAY).toISOString(),
    renews_at: live && !cancel ? iso(end) : null,
    ends_at: live && cancel ? iso(cancel) : null,
    stripe_subscription_id: s.id,
  };
}
/** The one that counts: a live one before an ended one, then the newest. */
export const best = (all: Sub[]) => [...all].sort((a, b) => Number(isLive(b)) - Number(isLive(a)) || b.created - a.created)[0] as Sub | undefined;

/** Stripe-Signature: t=…,v1=…  An HMAC of "t.body", no older than five minutes. */
export async function signed(raw: string, header: string | null, secret: string, now: number): Promise<boolean> {
  const parts = (header ?? "").split(",").map((x) => x.trim().split("="));
  const t = parts.find(([k]) => k === "t")?.[1] ?? "";
  if (!secret || !/^\d+$/.test(t) || Math.abs(now / 1000 - Number(t)) > 300) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  for (const [k, v] of parts) {
    if (k !== "v1" || !/^[0-9a-f]{64}$/.test(v ?? "")) continue;
    const sig = Uint8Array.from(v.match(/../g)!, (h) => parseInt(h, 16));
    if (await crypto.subtle.verify("HMAC", key, sig, new TextEncoder().encode(`${t}.${raw}`))) return true; // compares in constant time
  }
  return false;
}
