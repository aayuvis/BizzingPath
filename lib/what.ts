/** What the app is, said the same way everywhere: the first screen, the invitation, the join page, search results. Numbers are checked in tests/unit/pitch.test.ts. */
export const WHAT = {
  title: "Excel at work in America",
  line: "Your language coach and career coach.",
  /** Who made it, without names (the owner confirmed it is true and asked for it, 29 Dec 2026). One line to take out if an employer objects. */
  by: "Built by an IIT graduate and US executives who made the move themselves.",
  language: { name: "Language coach", text: "Speak clear American English, five minutes a day." },
  career: { name: "Career coach", text: "Stand out and move up. 12 tailor-made courses, 140+ chapters and real stories." },
} as const;

/** The long course: what anyone may read about it. The course itself is only on the members' server. */
export const LAWS = { title: "24 Laws of Leadership", line: "Real stories, one clear method for each law, and practice until you can do it without notes.", size: "Twelve weeks, two laws a week, 20 minutes each." } as const;
