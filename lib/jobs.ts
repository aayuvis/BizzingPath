/** Finding the job, before there is an interview: seven steps, searches filled in, and a list of groups by area. Words in data/jobs/hunt.json, groups in data/jobs/groups.json. Pure. */
import { z } from "zod";
import raw from "@/data/jobs/hunt.json";
import groups from "@/data/jobs/groups.json";

const t = z.string().min(2), url = z.string().regex(/^https:\/\//), ai = z.strictObject({ line: t, prompt: t });
export const HUNT_IDS = ["profile", "search", "person", "head", "nets", "room", "apply"] as const;
export type HuntId = (typeof HUNT_IDS)[number];
const Hunt = z.strictObject({
  title: t, short: t, promise: t, checked: t,
  steps: z.array(z.strictObject({
    id: z.enum(HUNT_IDS), title: t, min: z.number(), line: t, intro: t, source: z.strictObject({ label: t, url }).optional(),
    parts: z.array(z.strictObject({ h: t, do: z.array(t).min(2) })).min(2),
    /** Words to copy. What goes in the blanks is in [brackets]. */
    say: z.array(z.strictObject({ h: t, text: t })), ai: ai.optional(),
    places: z.array(z.strictObject({ name: t, url, for: t })).optional(), placesNote: t.optional(),
    more: z.array(z.strictObject({ to: z.string().startsWith("/"), label: t })),
  })).length(HUNT_IDS.length),
  line: z.strictObject({ title: t, parts: z.array(z.strictObject({ label: t, eg: t })).length(4) }),
  fields: z.array(z.strictObject({ id: t, label: t })),
});
export const HUNT = Hunt.parse(raw);
export type HuntStep = (typeof HUNT.steps)[number];

const Group = z.strictObject({ name: t, url, for: t, fields: z.array(t).min(1), /** one area it is in; without it, the group is national */ metro: t.optional(), /** areas where we saw a chapter */ metros: z.array(t).optional(), cost: z.enum(["free", "some free", "paid", "unknown"]), note: t.optional() });
export type Group = z.infer<typeof Group>;
export const GROUPS = z.array(Group).parse(groups);
export const AREAS = [...new Set(GROUPS.flatMap((g) => g.metro ?? []))].sort();

const plain = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/** Your area first, then groups with a chapter seen there, then the other national ones. Words match anywhere in what the card says. */
export function findGroups(q: { text?: string; area?: string; field?: string }): Group[] {
  const words = plain(q.text ?? "").split(/\s+/).filter(Boolean), field = q.field && q.field !== "all" ? q.field : null;
  const label = (id: string) => HUNT.fields.find((f) => f.id === id)?.label ?? "";
  const rank = (g: Group) => (g.metro ? 0 : q.area && g.metros?.includes(q.area) ? 1 : 2);
  // a group for this field before a group for everyone
  const near = (g: Group) => (field && !g.fields.includes(field) ? 1 : 0);
  return GROUPS
    .filter((g) => (q.area ? !g.metro || g.metro === q.area : !g.metro || words.length > 0))
    .filter((g) => !field || g.fields.includes(field) || g.fields.includes("anyone"))
    .filter((g) => { const hay = plain([g.name, g.for, g.metro, ...(g.metros ?? []), ...g.fields.map(label)].join(" ")); return words.every((w) => hay.includes(w)); })
    .sort((a, b) => rank(a) - rank(b) || near(a) - near(b));
}

/** Searches, filled in. They open the other site only when tapped. */
export function searches(job: string, area: string) {
  const j = job.trim(), a = area.trim(), u = (base: string, q: Record<string, string>) => `${base}?${new URLSearchParams(q)}`;
  return {
    jobs: [
      { label: "This week’s jobs on LinkedIn", url: u("https://www.linkedin.com/jobs/search/", { keywords: j, ...(a ? { location: a } : {}), f_TPR: "r604800" }) },
      { label: "Managers saying “I’m hiring”", url: u("https://www.linkedin.com/search/results/content/", { keywords: `"hiring" "${j}" ${a}`.trim() }) },
      { label: "On companies’ own job pages", url: u("https://www.google.com/search", { q: `"${j}" ${a} (site:greenhouse.io OR site:lever.co OR site:ashbyhq.com OR site:myworkdayjobs.com)`.replace(/\s+/g, " ") }) },
    ],
    people: [{ label: `People who do this job`, url: u("https://www.linkedin.com/search/results/people/", { keywords: `${j} ${a}`.trim() }) }],
    head: [{ label: "Recruiters in your field", url: u("https://www.linkedin.com/search/results/people/", { keywords: `recruiter ${j} ${a}`.trim() }) }],
    events: [
      { label: "Events on Meetup", url: u("https://www.meetup.com/find/", { keywords: j, source: "EVENTS" }) },
      { label: "Events in your area", url: u("https://www.google.com/search", { q: `${j} networking events ${a}`.trim() }) },
    ],
  };
}

/** Kept on this device: which steps are done. The job and the area they type are never kept. */
export type HuntLog = HuntId[];
export const nextHunt = (done: HuntLog) => HUNT_IDS.find((x) => !done.includes(x)) ?? null;
/** The one breath, as it will sound. Empty until the first two are filled in. */
export function oneBreath(f: string[]): string {
  const [who, what, next, ask] = f.map((x) => (x ?? "").trim().replace(/[.\s]+$/, ""));
  if (!who || !what) return "";
  return [`I work with ${who} when they ${what}.`, next && `Now I’m looking at ${next}.`, ask && (ask.endsWith("?") ? ask : `${ask}?`)].filter(Boolean).join(" ");
}
