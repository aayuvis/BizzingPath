/**
 * What is counted, and only that: totals. Shared by the app (lib/count.ts) and the server (server/members/handler.ts).
 * A count is two words, a kind and a name: ["page","today"]. No id, no address, nothing typed, nothing that says who.
 */
export type Count = [kind: string, name: string];
/** The first part of an address, and nothing else, may be a page. */
export const PAGES = ["home", "learn", "guides", "lessons", "videos", "speak", "today", "path", "library", "accent", "americanisms", "coach", "me", "watch", "lesson", "journeys", "session", "daily", "swipe", "reference", "reference-cards", "tools", "practice", "dress", "style", "usa", "interview", "jobs", "laws", "notes", "check", "move", "start", "join", "terms", "privacy", "delete"];
export const SOURCES = ["youtube", "google", "search", "linkedin", "instagram", "facebook", "whatsapp", "x", "reddit", "chatgpt", "claude", "gemini", "perplexity", "copilot", "other", "direct"] as const;
const FIXED: Record<string, readonly string[]> = { visit: ["day", "week", "month", "new"], from: SOURCES, on: ["phone", "tablet", "computer"], page: PAGES };
/** A lesson, a video, a talk: the app's own short names ("1.4", "v:toon-tone", "talk:raise"). */
const REF = /^[A-Za-z0-9][A-Za-z0-9 .:_-]{0,47}$/;
export const isCount = (x: unknown): x is Count =>
  Array.isArray(x) && x.length === 2 && typeof x[0] === "string" && typeof x[1] === "string" && (x[0] === "open" || x[0] === "done" ? REF.test(x[1]) : Object.hasOwn(FIXED, x[0]) && FIXED[x[0]].includes(x[1]));

/** An address → the page, and the thing it opened. A lesson's country is left out: it would say something about the reader. */
export function pageOf(path: string): Count[] {
  const [top = "home", a, b] = path.split("/").filter(Boolean);
  if (!PAGES.includes(top)) return [];
  const ref = ["guides", "lessons", "videos"].includes(top) ? a && `read:${a}`.slice(0, 48) : top === "lesson" ? a?.split("-")[2] : top === "journeys" && a ? `program:${a}` : top === "coach" ? (a === "up" ? b && `talk:${b}` : a && `coach:${a}`) : top === "me" && a === "skills" && b ? `skill:${b}` : top === "tools" && a ? `tool:${a}` : top === "session" && a ? `session:${a}` : top === "swipe" && a ? `swipe:${a}` : null;
  return [["page", top], ...(ref && REF.test(ref) ? [["open", ref] as Count] : [])];
}
const HOSTS: [RegExp, (typeof SOURCES)[number]][] = [
  // the AI apps first: two of them live at Google's and Bing's addresses
  [/(^|\.)(chatgpt\.com|chat\.openai\.com)$/, "chatgpt"], [/(^|\.)claude\.ai$/, "claude"], [/^(gemini|bard)\.google\.com$/, "gemini"], [/(^|\.)perplexity\.ai$/, "perplexity"], [/^copilot\.microsoft\.com$/, "copilot"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"], [/(^|\.)google\.[a-z.]+$|quicksearchbox/, "google"], [/(^|\.)(bing|duckduckgo|yahoo|ecosia|baidu|naver|yandex)\./, "search"], [/(^|\.)(linkedin\.com|lnkd\.in)$/, "linkedin"],
  [/(^|\.)instagram\.com$/, "instagram"], [/(^|\.)(facebook\.com|fb\.com)$/, "facebook"], [/(^|\.)(whatsapp\.com|wa\.me)$/, "whatsapp"], [/(^|\.)(twitter\.com|x\.com|t\.co)$/, "x"], [/(^|\.)(reddit\.com|redd\.it)$/, "reddit"],
];
/** Where they came from, as one of a dozen words. The address itself is never sent. `tag`: ?from=youtube on a link of ours. */
export function sourceOf(referrer: string, here: string, tag: string | null): (typeof SOURCES)[number] {
  const t = SOURCES.find((s) => s === (tag === "chatgpt.com" ? "chatgpt" : tag)); // ChatGPT adds its own utm_source
  if (t) return t;
  let host = "";
  try { host = new URL(referrer).hostname; } catch { return "direct"; }
  return host === here ? "direct" : HOSTS.find(([re]) => re.test(host))?.[1] ?? "other";
}
/** The day in California, where the server's day turns too; and its Monday and its month. */
export function dates(now: number) {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return { day, week: d.toISOString().slice(0, 10), month: day.slice(0, 7) };
}
/** What this visit adds: at most one a day, a week and a month for a device. `last`: the day it was counted before. */
export function visits(last: string | null, now: number): Count[] {
  const t = dates(now), was = last && /^\d{4}-\d\d-\d\d$/.test(last) ? last : "";
  if (was >= t.day) return [];
  return [["visit", "day"], ...(was < t.week ? [["visit", "week"] as Count] : []), ...(was.slice(0, 7) < t.month ? [["visit", "month"] as Count] : []), ...(was ? [] : [["visit", "new"] as Count])];
}
