"use client";
/**
 * The few things the iPhone and Android apps do that a browser can't. No library: the app puts
 * window.Capacitor on the page, and on the website every one of these does nothing.
 */
import { useSyncExternalStore } from "react";
import { APP } from "./base";

interface Bridge { getPlatform(): "ios" | "android" | "web"; nativePromise<T>(plugin: string, method: string, options?: object): Promise<T> }
const bridge = () => (APP && typeof window !== "undefined" ? (window as unknown as { Capacitor?: Bridge }).Capacitor : undefined);
const never = () => () => {};

/** Google allows no price, buy button or link to one unless its own payment is used, so the Android app only signs people in. */
export const useCanBuy = () => useSyncExternalStore(never, () => bridge()?.getPlatform() !== "android", () => true);

/** The phone's own share sheet. False when there is none, or it was closed. */
export async function shareLink(url: string, text?: string): Promise<boolean> {
  try { await bridge()!.nativePromise("Share", "share", { url, text }); return true; } catch { return false; }
}

/** The daily reminder: a time they chose, kept and rung by the phone itself. Nothing is sent. */
const KEY = "uc_remind", EVT = "uc-remind";
export interface At { hour: number; minute: number }
let memo: { raw: string | null; v: At | null } = { raw: null, v: null };
function read(): At | null {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch {}
  if (raw !== memo.raw) memo = { raw, v: raw ? toAt(raw) : null };
  return memo.v;
}
/** "08:30" → { hour: 8, minute: 30 }; null when it isn't a time. */
export function toAt(s: string): At | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(s);
  return m ? { hour: Number(m[1]), minute: Number(m[2]) } : null;
}
export const useReminder = () => useSyncExternalStore((cb) => { window.addEventListener(EVT, cb); return () => window.removeEventListener(EVT, cb); }, read, () => null);

/** One for each day of the week, Sunday first. Never a count of days, never what was missed. */
export const LINES = [
  "A quiet five minutes before the week starts.",
  "One small move for this week’s meetings.",
  "Five minutes, one thing you can use today.",
  "Halfway through the week. Today’s cards are ready.",
  "One line worth having ready before your next call.",
  "End the week with one thing you’ll use on Monday.",
  "Coffee and a short video?",
];
const ids = LINES.map((_, i) => ({ id: i + 1 }));

export async function setReminder(time: string | null): Promise<"on" | "off" | "blocked"> {
  const b = bridge(), at = time ? toAt(time) : null;
  if (!b) return "blocked";
  const keep = (v: string | null) => {
    try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch {}
    window.dispatchEvent(new Event(EVT));
  };
  const run = <T,>(method: string, o?: object) => b.nativePromise<T>("LocalNotifications", method, o);
  try {
    if (!at) { await run("cancel", { notifications: ids }); keep(null); return "off"; }
    if ((await run<{ display: string }>("requestPermissions")).display !== "granted") return "blocked";
    await run("cancel", { notifications: ids }).catch(() => {});
    await run("schedule", { notifications: LINES.map((body, i) => ({ id: i + 1, title: "Uprooters Club", body, schedule: { on: { weekday: i + 1, ...at } } })) });
    keep(time);
    return "on";
  } catch {
    return "blocked";
  }
}
