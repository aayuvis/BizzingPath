/**
 * Counts what gets used, without knowing who: lib/usage.ts says what. Totals go to our own server, never to anyone else.
 * Only on our own site. Off when the browser asks not to be tracked, for robots, and on a device that opened ?count=0 (the owner's).
 * On the device it keeps one date, uc_day: when it was last counted.
 */
import { dates, sourceOf, visits, type Count } from "./usage";

const URL_ = (process.env.NEXT_PUBLIC_MEMBERS_URL ?? "").replace(/\/+$/, "");
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch {} };
/** uc_count: "0" never, "1" always (the tests), nothing: only on the real site. */
function on(): boolean {
  if (typeof window === "undefined" || !URL_ || typeof localStorage === "undefined") return false;
  const c = get("uc_count");
  if (c) return c === "1";
  const n = navigator as Navigator & { globalPrivacyControl?: boolean };
  return /^(www\.)?uprootersclub\.com$/.test(location.hostname) && !n.webdriver && !n.globalPrivacyControl && n.doNotTrack !== "1" && !/bot|crawl|spider|preview|headless/i.test(n.userAgent);
}
/** ?from=youtube on a link of ours, read before the page moves on. */
const tag = typeof window === "undefined" ? null : new URLSearchParams(location.search).get("from") ?? new URLSearchParams(location.search).get("utm_source");
/** told: the day already counted, or on its way. */
let queue: Count[] = [], timer: ReturnType<typeof setTimeout> | undefined, told = "", listening = false;

export function count(...items: Count[]) {
  if (!items.length || !on()) return;
  queue.push(...items);
  if (!listening) { listening = true; document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") send(); }); }
  timer ??= setTimeout(send, 3000);
}
function send() {
  clearTimeout(timer); timer = undefined;
  if (!queue.length) return;
  const now = Date.now(), { day } = dates(now), first = told === day ? [] : visits(get("uc_day"), now);
  if (first.length) {
    told = day;
    const wide = Math.min(screen.width, screen.height);
    first.push(["from", sourceOf(document.referrer, location.hostname, tag)], ["on", !matchMedia("(pointer: coarse)").matches ? "computer" : wide >= 600 ? "tablet" : "phone"]);
  }
  const items = [...first, ...queue].slice(0, 40);
  queue = [];
  // keepalive: it still arrives when the page closes. Lost without a connection, and that is fine.
  fetch(`${URL_}/count`, { method: "POST", body: JSON.stringify({ items }), keepalive: true })
    .then((r) => { if (!r.ok) told = ""; else if (first.length) set("uc_day", day); }, () => { told = ""; });
}
