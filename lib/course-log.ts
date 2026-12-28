/** Which days of the daily courses are done. Kept apart from lib/course.ts so lib/lesson/state.ts does not carry the words of the courses to every page. Pure. */
export type CourseId = "accent" | "americanisms";
/** day id → the day it was first finished */
export type CourseLog = Record<CourseId, Record<string, number>>;
export const NO_COURSE: CourseLog = { accent: {}, americanisms: {} };
export const finishDay = (l: CourseLog, c: CourseId, id: string, today: number): CourseLog => (l[c]?.[id] !== undefined ? l : { ...NO_COURSE, ...l, [c]: { ...l[c], [id]: today } });
export const nextDay = (ids: readonly string[], done: Record<string, number>): string | null => ids.find((id) => done[id] === undefined) ?? null;
