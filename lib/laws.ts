/** The 24 Laws course. Its words are not here: they come from the members' server (server/members/laws.ts). This is their shape, and the way through them. Pure. */
export type Option = [line: string, why: string, right: 0 | 1];
export type Block =
  | ["kick" | "h" | "q" | "big" | "p" | "mut" | "say" | "they" | "draw", string]
  | ["ul" | "ol", string[]]
  | ["way", [name: string, time: string][]]
  | ["box", string, string, 1?]
  | ["final", string, string[]]
  | ["ask", string, Option[]]
  | ["write", number, string]
  | ["clock", [name: string, minutes: number][]]
  | ["film", string, number]
  | ["link", string, string]
  | ["prompts", [title: string, prompt: string][], string]
  | ["level"];
export interface Step { b: Block[]; /** the story's painting beside it */ pic?: 1; cover?: 1 }
export interface LawPage {
  id: string; name: string; line: string; ch: number; week: number; alt?: string; img?: string; law?: 1; case?: 1;
  parts: Record<string, Step[]>; extras?: { h: string; p: string; items: { t: string; sign?: string; b: Block[] }[] }[];
}
export interface Course { chapters: string[]; minutes: number; hours: number; pages: LawPage[] }
/** What the device keeps. Nothing typed is in here: that stays with the other notes (bp_tools). */
export interface LawsLog { at: Record<string, string>; last?: string; done: string[]; level: Record<string, 0 | 1 | 2> }
export const NO_LAWS: LawsLog = { at: {}, done: [], level: {} };

export const PARTS = [["why", "Why"], ["what", "What"], ["how", "How"], ["practice", "Practice"]] as const;
export interface Place { part: string; n: number; of: number; step: Step; href: string }
/** Every screen of a page, in order. */
export const steps = (p: LawPage): Place[] => Object.entries(p.parts).flatMap(([part, all], i) => all.map((step, j) => ({ part, n: j + 1, of: all.length, step, href: i || j ? `#${p.id}/${part}/${j + 1}` : `#${p.id}` })));
/** "#focus-to-a-point/how/3" → where that is. An address that doesn't exist opens the page's first screen, or the list. */
export function whereAt(c: Course, hash: string): { page: LawPage; view: "step" | "done" | "extras"; all: Place[]; i: number } | null {
  const [id, part, n] = hash.replace(/^#/, "").split("/"), page = c.pages.find((p) => p.id === id);
  if (!page) return null;
  const all = steps(page), i = Math.max(0, all.findIndex((s) => s.part === part && s.n === (Number(n) || 1)));
  return { page, view: part === "done" ? "done" : part === "extras" && page.extras ? "extras" : "step", all, i };
}
/** The story's painting: public/laws. */
export const painting = (p: LawPage) => `/laws/st-${p.id}.webp`;
