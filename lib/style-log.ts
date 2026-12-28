/** What "Your work style" keeps: which side was tapped, by question, and which of its steps are done. Pure. */
export interface StyleLog { a: Record<string, 0 | 1>; done: string[] }
export const NO_STYLE: StyleLog = { a: {}, done: [] };
export const finished = (l: StyleLog) => l.done.includes("you");
export const stepDone = (l: StyleLog, id: string): StyleLog => ({ ...l, done: [...new Set([...l.done, id])] });
