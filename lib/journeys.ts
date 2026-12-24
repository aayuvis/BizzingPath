/**
 * The journeys anyone can add to their plan: women who moved here, women who grew up here,
 * life around the job, and working next to AI (docs/journeys, data/journeys). Opt-in by a tap: the app never asks who
 * anyone is, and which journey was added stays on the device. Pure.
 */
import DATA from "../data/journeys/journeys.json";

export interface Journey { id: string; title: string; line: string; lessons: string[]; /** the lesson whose picture it wears */ cover: string }
export const JOURNEYS = DATA as { journeys: Journey[]; builds: Record<string, string[]> };

/** "M3", "U1", "H6", "W2": a journey lesson, not one of the 64 framework items. */
export const isJourney = (itemId: string) => /^[MUHW]\d{1,2}$/.test(itemId);
export const journeyPackId = (item: string) => `US-L2-${item}`;
export const JOURNEY_LESSONS = Object.keys(JOURNEYS.builds).map(journeyPackId);
export const journeyById = (id: string) => JOURNEYS.journeys.find((j) => j.id === id);

/** The journeys a lesson is in; the added one first, so "next" stays on the road you are on. */
export const journeyOf = (item: string, added: string[] = []) => {
  const all = JOURNEYS.journeys.filter((j) => j.lessons.includes(item));
  return all.find((j) => added.includes(j.id)) ?? all[0];
};

/** The first lesson not finished yet, starting after `from` and coming round. */
export function nextIn(j: Journey, done: (packId: string) => boolean, from?: string): string | null {
  const i = from ? j.lessons.indexOf(from) + 1 : 0;
  return [...j.lessons.slice(i), ...j.lessons.slice(0, i)].find((x) => x !== from && !done(journeyPackId(x))) ?? null;
}
