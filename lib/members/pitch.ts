import { WHAT } from "@/lib/what";

/** The invitation after 20 seconds: what membership is worth. Every number is checked against the app in tests/unit/pitch.test.ts. */
export const PITCH = {
  title: `${WHAT.title}.`,
  line: WHAT.by,
  points: [
    { icon: "mic", title: WHAT.language.name, text: "Clear American English, five minutes a day." },
    { icon: "talk", title: WHAT.career.name, text: "32 hard talks, plus interviews and promotions." },
    { icon: "map", title: "12 tailor-made courses", text: "140+ chapters, from first US job to leader." },
    { icon: "story", title: "Real stories", text: "From people who moved here, and from history." },
  ],
  worth: "Less than one lunch a month.",
  safe: "Renews until you cancel. Full refund within 14 days of paying.",
} as const;

export const WAIT = 20; // seconds the site has been open and looked at
export const AGAIN = 7 * 86400_000; // then not for a week
/** Never in the middle of something: a lesson, the opening questions, the plain pages, or joining itself. Nor on a page someone found in a search and is reading: it has its own way in, and search engines mark down a page that covers itself. */
const QUIET = ["lesson", "start", "check", "move", "join", "terms", "privacy", "delete", "session", "learn", "guides", "lessons", "videos", "speak"];
/** `here`: seconds on this page: one is enough, so someone moving fast sees it too. `busy`: a film, a sound, an open window or typing. */
export function due(o: { path: string; secs: number; here: number; shown: number | null; member: boolean; busy: boolean; now: number }): boolean {
  if (o.member || o.busy || o.secs < WAIT || o.here < 1) return false;
  if (o.shown !== null && o.now - o.shown < AGAIN) return false;
  const top = o.path.split("/").filter(Boolean)[0] ?? "";
  return top !== "" && !QUIET.includes(top);
}
