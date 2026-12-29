/** The invitation after half a minute: what membership is worth. Every number is checked against the app in tests/unit/pitch.test.ts. */
export const PITCH = {
  title: "You’re good at this. Make sure they know it.",
  line: "Nobody explains how work in America really runs. This does, a few minutes a day.",
  points: [
    { icon: "mic", title: "Accent training", text: "30 days, five minutes a day." },
    { icon: "talk", title: "A coach for the hard talks", text: "32 situations, from a raise to a no." },
    { icon: "map", title: "US work culture, decoded", text: "60+ lessons, tuned to your country." },
    { icon: "up", title: "Interviews and promotions", text: "Tell your story. Get to the next level." },
  ],
  worth: "Less than one lunch a month.",
  safe: "Renews until you cancel. Full refund within 14 days of paying.",
} as const;

export const WAIT = 30; // seconds the site has been open and looked at
export const AGAIN = 7 * 86400_000; // then not for a week
/** Never in the middle of something: a lesson, the opening questions, the plain pages, or joining itself. */
const QUIET = ["lesson", "start", "check", "move", "join", "terms", "privacy", "session"];
/** `here`: seconds on this page: one is enough, so someone moving fast sees it too. `busy`: a film, a sound, an open window or typing. */
export function due(o: { path: string; secs: number; here: number; shown: number | null; member: boolean; busy: boolean; now: number }): boolean {
  if (o.member || o.busy || o.secs < WAIT || o.here < 1) return false;
  if (o.shown !== null && o.now - o.shown < AGAIN) return false;
  const top = o.path.split("/").filter(Boolean)[0] ?? "";
  return top !== "" && !QUIET.includes(top);
}
