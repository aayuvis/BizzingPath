/**
 * OWNER REVIEW: this file is product judgement, not lesson content. It says which
 * lessons answer which situation, and which skill each lesson builds. Change a line
 * here and the curriculum and the Presence Map follow. Item ids are framework ids.
 */
export const TIMES = [
  { id: "none", label: "Not there yet" },
  { id: "lt6m", label: "Under 6 months" },
  { id: "6to24", label: "6 to 24 months" },
  { id: "2plus", label: "2 to 10 years" },
  { id: "10plus", label: "10 years or more" },
  { id: "always", label: "I grew up here" },
] as const;
export type TimeId = (typeof TIMES)[number]["id"];

export const ROLES = [
  { id: "ic", label: "Individual contributor" },
  { id: "manager", label: "Manager" },
  { id: "director", label: "Director" },
  { id: "exec", label: "VP or C-suite" },
] as const;
export type RoleId = (typeof ROLES)[number]["id"];

/** An uprooter is anyone who wants to do well in American work, however long they have been here (the owner, 24 Dec 2026). */
export const settled = (t: TimeId) => t === "2plus" || atHome(t);
export const atHome = (t: TimeId) => t === "10plus" || t === "always";

/** Most useful lesson first. `lead` is for people who lead others: those come first for them. */
export const ISSUES = [
  { id: "speak-up", label: "I’m told to speak up more", items: ["0.6", "1.5", "1.1"], lead: ["4.1", "3.2"] },
  { id: "credit", label: "Others get credit for my ideas", items: ["1.6", "2.1", "1.5"], lead: ["3.4", "3.5"] },
  { id: "emails", label: "My emails land wrong", items: ["0.9", "1.9", "1.7"], lead: ["3.1", "3.2"] },
  { id: "passed-over", label: "I was passed over", items: ["2.7", "2.2", "2.8"], lead: ["3.5", "3.6"] },
  { id: "blunt", label: "I’m told I’m too blunt", items: ["0.4", "1.7"], lead: ["4.6", "3.12"] },
  { id: "feedback", label: "I can’t read the feedback I get", items: ["1.8", "0.3"], lead: ["3.5", "3.12"] },
  { id: "yes", label: "They heard yes. I meant maybe", items: ["0.3", "1.4"], lead: ["3.3", "3.4"] },
  { id: "ramble", label: "I lose people when I explain", items: ["1.1", "1.9"], lead: ["3.1", "4.1"] },
  { id: "small-talk", label: "Small talk is hard work", items: ["0.8", "2.6"], lead: ["3.6", "3.7"] },
  { id: "zones", label: "Late-night calls with my home country", items: ["1.11", "1.10"], lead: ["3.11", "3.9"] },
] as const;
/** The ground rule closest to each situation or goal, for a path that has only the ground rules so far. */
export const GROUND: Record<string, string> = { credit: "0.2", "passed-over": "0.1", ramble: "0.9", promoted: "0.1", lead: "0.2", pay: "0.10", change: "0.10", interview: "0.3", review: "0.10", stage: "0.6", english: "0.9" };
export type IssueId = (typeof ISSUES)[number]["id"];
export const MAX_ISSUES = 3;

/** What is next at work, and nothing about life outside it: no family, health or visa questions (BUILD.md §9). Each can have a day (lib/coach/next.ts). */
export const GOALS = [
  { id: "land", label: "Settle in fast", items: ["0.1", "0.5", "0.8"], lead: ["3.1", "3.7"] },
  { id: "promoted", label: "Get promoted", items: ["2.7", "2.2", "2.4"], lead: ["3.5", "4.2"] },
  { id: "change", label: "Change jobs", items: ["2.9", "2.3", "2.6"], lead: ["4.5", "4.12"] },
  { id: "pay", label: "Get a raise", items: ["2.5", "2.4"], lead: ["4.2"] },
  { id: "interview", label: "A job interview", items: ["2.3", "1.1", "2.9"], lead: ["4.5", "4.2"] },
  { id: "review", label: "My yearly review", items: ["2.4", "1.8", "2.7"], lead: ["3.5", "4.2"] },
  { id: "stage", label: "A big presentation", items: ["1.5", "1.1", "2.1"], lead: ["4.1", "3.2"] },
  { id: "lead", label: "Lead a team", leadLabel: "Lead my team better", items: ["1.10", "1.3", "2.2"], lead: ["3.8", "3.9"] },
  { id: "english", label: "Sound better in English", items: ["0.3", "1.1", "0.9"], lead: ["3.7", "3.1"] },
] as const;
export const goalLabel = (g: (typeof GOALS)[number], role: RoleId): string => ("leadLabel" in g && role !== "ic" ? g.leadLabel : g.label);
export type GoalId = (typeof GOALS)[number]["id"];

/** Six skills that hold across levels, so "start" and "now" stay comparable as you climb. */
export const AXES = [
  { id: "clarity", label: "Clarity", items: ["0.3", "0.9", "1.1", "1.9", "2.3", "3.1", "3.2", "4.2", "4.3"] },
  { id: "voice", label: "Voice", items: ["0.6", "1.4", "1.5", "1.10", "3.3", "3.7", "4.1", "4.6"] },
  { id: "ownership", label: "Ownership", items: ["0.1", "0.2", "1.2", "1.3", "1.11", "1.12", "3.9", "3.11", "4.9", "4.10"] },
  { id: "tone", label: "Tone", items: ["0.4", "0.5", "0.7", "0.8", "1.7", "1.8", "3.6", "3.10", "3.12", "4.7"] },
  { id: "visibility", label: "Visibility", items: ["1.6", "2.1", "2.4", "2.10", "3.4", "3.5", "4.4", "4.12"] },
  { id: "career", label: "Career", items: ["0.10", "2.2", "2.5", "2.6", "2.7", "2.8", "2.9", "3.8", "4.5", "4.8", "4.11"] },
] as const;
export type AxisId = (typeof AXES)[number]["id"];

/** Every item, in framework order. */
export const ALL_ITEMS: string[] = AXES.flatMap((a) => [...a.items] as string[]).sort((a, b) => Number(a[0]) - Number(b[0]) || Number(a.slice(2)) - Number(b.slice(2)));
