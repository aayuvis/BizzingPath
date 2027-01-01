"use client";
/**
 * Being a member, on this device. Everything here is off unless NEXT_PUBLIC_MEMBERS_URL is set.
 * One key, not one of the bp_ ones ("uc_member"): erasing or moving your progress doesn't touch your membership.
 */
import { useSyncExternalStore } from "react";
import { APP } from "../base";
import type { Course } from "../laws";
import { itemOf, type Lessons } from "../lesson/state";
import { MEMBERS_ON, TRIAL_RUN, type Member, type Plan, type Prices } from "./plans";

const URL_ = (process.env.NEXT_PUBLIC_MEMBERS_URL ?? "").replace(/\/+$/, "");
const KEY = "uc_member", EVT = "uc-member", DAY = 86400_000;

/** `at`: when the server last answered. */
export interface Saved { access: string; refresh: string; exp: number; at: number; member: Member }

/**
 * Open now? Without a connection the last answer holds until its date, and a membership that renews
 * by itself gets a week more: long enough for a trip, not for good.
 */
export function openNow(s: Pick<Saved, "member"> | null, now: number): boolean {
  if (!s?.member.open || !s.member.until) return false;
  const until = Date.parse(s.member.until);
  return now < until || (!!s.member.renews && now < until + 7 * DAY);
}

/** The free lesson is the first one they really began: past its second screen, or finished. Keys keep the order they were made in. */
export function freeItem(lessons: Lessons): string | null {
  const id = Object.keys(lessons).find((k) => lessons[k].completedAt || lessons[k].step >= 2);
  return id ? itemOf(id) : null;
}

/** Free for everyone, to the letter; anything not here, now or later, is for members. */
const FREE = ["", "today", "path", "start", "check", "move", "library", "watch", "me", "notes", "join", "terms", "privacy", "delete", "learn", "guides", "lessons", "videos", "speak"];
export function isFree(path: string, lessons: Lessons): boolean {
  const [top, id] = path.split("/").filter(Boolean);
  if (top === "lesson" && id) {
    const mine = freeItem(lessons);
    return mine === null || mine === itemOf(id);
  }
  return FREE.includes(top ?? "");
}

let memo: { raw: string | null; v: Saved | null } = { raw: null, v: null };
export function saved(): Saved | null {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch {}
  if (raw !== memo.raw) {
    let v: Saved | null = null;
    try { v = raw ? (JSON.parse(raw) as Saved) : null; } catch {}
    memo = { raw, v: v?.member ? v : null };
  }
  return memo.v;
}
function put(s: Saved | null) {
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch {}
  window.dispatchEvent(new Event(EVT));
}
const subscribe = (cb: () => void) => {
  window.addEventListener(EVT, cb);
  window.addEventListener("storage", cb);
  return () => { window.removeEventListener(EVT, cb); window.removeEventListener("storage", cb); };
};
const TRY = "uc_try";
const trying = () => { try { return localStorage.getItem(TRY) === "1"; } catch { return false; } };
/** ?try=1 on /join turns a private try on for this device, ?try=0 turns it off. */
export function setTry(v: string | null) {
  if (!TRIAL_RUN || (v !== "1" && v !== "0")) return;
  try { if (v === "1") localStorage.setItem(TRY, "1"); else localStorage.removeItem(TRY); } catch {}
  window.dispatchEvent(new Event(EVT));
}
/** Is there membership on this device? */
export const useMembersOn = (): boolean => useSyncExternalStore(subscribe, () => MEMBERS_ON && (!TRIAL_RUN || trying()), () => MEMBERS_ON && !TRIAL_RUN);
/** undefined until the page is awake; null when signed out. */
export const useMember = (): Saved | null | undefined => useSyncExternalStore(subscribe, saved, () => undefined);

export type Why = "offline" | "down" | "slow" | "email" | "code" | "signin" | "members" | "offer" | "full" | "used" | "already" | "changed" | "consent" | "none" | "bad";
/** What went wrong, in words. */
export const SAID: Record<Why, string> = {
  offline: "You’re offline. Connect and try again.",
  down: "Something is wrong on our side. Nothing was charged. Please try again in a few minutes.",
  slow: "Too many tries. Please wait a little, then try again.",
  email: "That email doesn’t look right. Please check it.",
  code: "That code didn’t work. Check the newest email, or send a new code.",
  signin: "Please sign in again.",
  members: "This part is for members.",
  offer: "That code isn’t one we can use. Check the spelling, or it may have run out.",
  full: "All the places on this code are taken.",
  used: "You’ve already used this code.",
  already: "You’re already a member.",
  changed: "The price or the dates have changed. Please look at them again.",
  consent: "Please tick the box first.",
  none: "There is nothing to manage yet.",
  bad: "That didn’t work. Please try again.",
};
export class MembersError extends Error {
  constructor(public why: Why, public more: { trial?: boolean; prices?: Prices } = {}) { super(why); }
}
export const said = (e: unknown) => SAID[e instanceof MembersError ? e.why : "bad"] ?? SAID.bad;

async function post<T>(path: string, body: object, token?: string): Promise<T> {
  let r: Response;
  try {
    r = await fetch(URL_ + path, { method: "POST", headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body), signal: AbortSignal.timeout(20_000) });
  } catch {
    throw new MembersError(navigator.onLine ? "down" : "offline");
  }
  if (r.ok && r.headers.get("content-type") === "application/octet-stream") return new Response(r.body!.pipeThrough(new DecompressionStream("gzip"))).json() as Promise<T>;
  const j = await r.json().catch(() => ({ error: "down" }));
  if (!r.ok) throw new MembersError(j.error ?? "down", j);
  return j as T;
}
/** The 24 Laws, from the members' server. Kept in memory only: it isn't written down on the device. */
let course: Promise<Course> | null = null;
export const laws = () => (course ??= mine<Course>("/laws").catch((e) => { course = null; throw e; }));
type SignIn = { access: string; refresh: string; expires: number; member: Member };
const keep = (s: SignIn) => put({ access: s.access, refresh: s.refresh, exp: Date.now() + s.expires * 1000, at: Date.now(), member: s.member });
const update = (member: Member) => { const s = saved(); if (s) put({ ...s, member, at: Date.now() }); };

export const plans = async () => (await post<{ prices: Prices }>("/plans", {})).prices;
export const sendCode = (email: string) => post("/code", { email });
export async function verify(email: string, code: string, news = false) { keep(await post<SignIn>("/verify", { email, code, ...(news ? { news } : {}) })); }
export async function setNews(news: boolean) { update((await mine<{ member: Member }>("/news", { news })).member); }
export const signOut = () => { course = null; put(null); };

/** One renewal at a time, across tabs: the key that renews a sign-in works once. */
async function token(force = false): Promise<string> {
  const run = async () => {
    const s = saved();
    if (!s) throw new MembersError("signin");
    if (!force && s.exp > Date.now() + 60_000) return s.access;
    try {
      const n = await post<SignIn>("/refresh", { refresh: s.refresh });
      keep(n);
      return n.access;
    } catch (e) {
      if (e instanceof MembersError && e.why === "signin") put(null);
      throw e;
    }
  };
  return navigator.locks ? navigator.locks.request("uc-member", run) : run();
}
async function mine<T>(path: string, body: object = {}): Promise<T> {
  try {
    return await post<T>(path, body, await token());
  } catch (e) {
    if (!(e instanceof MembersError) || e.why !== "signin" || !saved()) throw e;
    return post<T>(path, body, await token(true));
  }
}
/** How things stand. `fresh` asks Stripe itself, for the moments just after paying or cancelling. */
export async function check(fresh = false): Promise<Member> {
  const { member } = await mine<{ member: Member }>("/me", { fresh });
  update(member);
  return member;
}
export type Offer = { kind: "tester"; months: number };
export const offer = (code: string) => mine<Offer>("/offer", { code });
export const checkout = (o: { plan: Plan; cents: number; trial: boolean; code?: string; consent: string }) => mine<{ url: string }>("/checkout", o);
export async function tester(code: string) { update((await mine<{ member: Member }>("/checkout", { code })).member); }
export const portal = (to?: "cancel") => mine<{ url: string }>("/portal", { to });
export async function removeAccount() { await mine("/delete", { sure: true }); put(null); }

/** Off to Stripe: only ever to a secure page. */
export function go(url: string) {
  if (!url.startsWith("https://")) throw new MembersError("bad");
  // In the apps the page opens in the phone's browser, so look again when they come back.
  if (APP) document.addEventListener("visibilitychange", function back() {
    if (document.visibilityState !== "visible") return;
    document.removeEventListener("visibilitychange", back);
    check(true).catch(() => {});
  });
  location.assign(url);
}
export const day = (d: string | number | Date) => new Date(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
