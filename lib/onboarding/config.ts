/**
 * OWNER REVIEW: this file is product judgement, not lesson content. It says which
 * lessons answer which situation, and which skill each lesson builds. Change a line
 * here and the curriculum and the Presence Map follow. Item ids are framework ids.
 */
export const TIMES = [
  { id: "none", label: "Not there yet" },
  { id: "lt6m", label: "Under 6 months" },
  { id: "6to24", label: "6 to 24 months" },
  { id: "2plus", label: "2 years or more" },
] as const;
export type TimeId = (typeof TIMES)[number]["id"];

export const ROLES = [
  { id: "ic", label: "Individual contributor" },
  { id: "manager", label: "Manager" },
  { id: "director", label: "Director" },
  { id: "exec", label: "VP or C-suite" },
] as const;
export type RoleId = (typeof ROLES)[number]["id"];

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
  { id: "zones", label: "Home-office calls run my evenings", items: ["1.11", "1.10"], lead: ["3.11", "3.9"] },
] as const;
export type IssueId = (typeof ISSUES)[number]["id"];
export const MAX_ISSUES = 3;

export const GOALS = [
  { id: "land", label: "Land well", items: ["0.1", "0.5", "0.8"], lead: ["3.1", "3.7"] },
  { id: "promoted", label: "Get promoted", items: ["2.7", "2.2", "2.4"], lead: ["3.5", "4.2"] },
  { id: "lead", label: "Lead a team", items: ["1.10", "1.3", "2.2"], lead: ["3.8", "3.9"] },
  { id: "pay", label: "Negotiate pay", items: ["2.5", "2.4"], lead: ["4.2"] },
] as const;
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

/**
 * The three scenarios are existing quiz questions from the user's own lens, word for
 * word. 0.3 and 0.6 for everyone (they drive the Level 0 override); the third by role.
 */
const Q: Record<string, Record<string, number>> = {
  "0.3": { IN: 1, CN: 1, DE: 2, JP: 1, KR: 1 },
  "0.6": { IN: 2, CN: 2, DE: 2, JP: 1, KR: 3 },
  "1.1": { IN: 1, CN: 1, DE: 1, JP: 1, KR: 1 },
  "1.3": { IN: 1, CN: 1, DE: 1, JP: 1, KR: 1 },
};
export function scenarioIds(lens: string, role: RoleId): { item: string; quizId: string }[] {
  return ["0.3", "0.6", role === "ic" ? "1.1" : "1.3"].map((item) => ({ item, quizId: `${lens}-L${item[0]}-${item}-q${Q[item][lens]}` }));
}

/** Every item, in framework order. */
export const ALL_ITEMS: string[] = AXES.flatMap((a) => [...a.items] as string[]).sort((a, b) => Number(a[0]) - Number(b[0]) || Number(a.slice(2)) - Number(b.slice(2)));
