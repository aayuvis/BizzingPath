/** Which words come next, and what counts as known. Pure, so it can be tested. */
import type { Lens } from "../content/schemas";
import { BANK, type SoundKey, type Word } from "./data";

export interface AccentLog {
  /** word → times said well, and the last day it was */
  words: Record<string, { n: number; day: number }>;
  /** sound → best of eight in the ear drill */
  ear: Record<string, number>;
}
export const EMPTY: AccentLog = { words: {}, ear: {} };
export const SET = 5;
/** Known: said well on two different days. */
export const KNOWN = 2;
export const known = (log: AccentLog, w: string) => (log.words[w]?.n ?? 0) >= KNOWN;

const rank = (w: Word, lens: Lens) => {
  const h = w.heard[lens];
  const i = BANK.order[lens].indexOf(h.sound);
  return (i < 0 ? 9 : i) + (h.as ? 0 : 20);
};

/** Five words: first any begun on an earlier day, then new ones, the lens's main sound first but never one sound five times. */
export function setFor(lens: Lens, log: AccentLog, day: number): Word[] {
  const open = BANK.words.filter((w) => !known(log, w.word) && log.words[w.word]?.day !== day);
  const again = open.filter((w) => log.words[w.word]).slice(0, 2);
  const fresh = open.filter((w) => !log.words[w.word]);
  const bySound = new Map<SoundKey, Word[]>();
  for (const w of [...fresh].sort((a, b) => rank(a, lens) - rank(b, lens))) bySound.set(w.heard[lens].sound, [...(bySound.get(w.heard[lens].sound) ?? []), w]);
  const out = [...again];
  while (out.length < SET && [...bySound.values()].some((v) => v.length)) for (const v of bySound.values()) if (v.length && out.length < SET) out.push(v.shift()!);
  if (out.length < SET) out.push(...BANK.words.filter((w) => !out.includes(w)).slice(0, SET - out.length));
  return out;
}

/** Once a day a word can move one step. */
export function said(log: AccentLog, word: string, day: number): AccentLog {
  const w = log.words[word];
  if (w?.day === day) return log;
  return { ...log, words: { ...log.words, [word]: { n: (w?.n ?? 0) + 1, day } } };
}
export const heardWell = (log: AccentLog, sound: SoundKey, score: number): AccentLog => ({ ...log, ear: { ...log.ear, [sound]: Math.max(score, log.ear[sound] ?? 0) } });
