/**
 * The journeys, five of the programs in the Library (lib/library.ts): women who moved here, women who grew up here,
 * life around the job, and working next to AI (docs/journeys, data/journeys). Opt-in by a tap: the app never asks who
 * anyone is, and what was chosen stays on the device. Pure.
 */
import DATA from "../data/journeys/journeys.json";

export interface Journey { id: string; title: string; line: string; lessons: string[]; /** the lesson whose picture it wears */ cover: string }
export const JOURNEYS = DATA as { journeys: Journey[]; builds: Record<string, string[]> };

/** "M3", "U1", "H6", "W2": a journey lesson, not one of the 64 framework items. */
export const isJourney = (itemId: string) => /^[MUHW]\d{1,2}$/.test(itemId);
export const journeyPackId = (item: string) => `US-L2-${item}`;
export const JOURNEY_LESSONS = Object.keys(JOURNEYS.builds).map(journeyPackId);
