"use client";
/**
 * Lesson state on the device (until accounts): progress per pack, the hook answer,
 * My Phrases, daily drills, challenges and checkpoint ratings. Mirrors the §8 tables
 * (lesson_progress, quiz_answers, phrases_saved, challenges, checkpoints) so the
 * cloud release can upload it as is. No free text is ever stored here.
 */
const EVT = "bp-store";
const read = <T,>(k: string, d: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : d;
  } catch {
    return d;
  }
};
const write = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
  window.dispatchEvent(new Event(EVT));
};
export function subscribeStore(cb: () => void) {
  window.addEventListener(EVT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVT, cb);
    window.removeEventListener("storage", cb);
  };
}

// ── hook answers ─────────────────────────────────────────────
const HOOKS = "bp_hooks";
export const getHook = (packId: string): string | null => read<Record<string, string>>(HOOKS, {})[packId] ?? null;
export const setHook = (packId: string, choice: string) => write(HOOKS, { ...read<Record<string, string>>(HOOKS, {}), [packId]: choice });
