/**
 * Content flags — BUILD.md §5.6. Flags surface in the admin view; they never
 * change the text. Detection is by text match wherever the doc allows it, plus
 * the few rules from the last content sweep that cannot be detected
 * (whole items under legal review, one known sensitive story).
 */
import type { PackDraft } from "./parse-pack";

type Flag = PackDraft["flags"][number];

/** Items whose every pack goes to the employment lawyer. */
export const LEGAL_ITEMS = new Set(["2.5", "2.8", "2.9", "3.10", "4.9", "4.12", "H1", "H2", "H6", "H7", "H8", "H9", "H10", "M8", "U9", "U10", "W10"]);

/** Text that sends a pack to legal review wherever it appears. */
export const LEGAL_TERMS: [RegExp, string][] = [
  [/\bat[- ]will\b/i, "at-will employment"],
  [/salary[- ]history/i, "salary-history bans"],
  [/\bWARN Act\b/i, "WARN Act"],
  [/\bFLSA\b/, "FLSA"],
  [/\bvisas?\b/i, "visas"],
  [/\bimmigra(?:tion|nt|nts|te|ted)\b/i, "immigration"],
];

const KINGS = /King[’']s Playbook/i;

/** Packs a human flagged in the content sweep (cannot be found by text). */
export const KNOWN_SENSITIVE_STORIES: Record<string, string> = {
  "KR-L4-4.11": "story references a real 2025 immigration enforcement action",
};

/** Every string in the pack with its path, for text-match flags. */
function* strings(v: unknown, path: string): Generator<[string, string]> {
  if (typeof v === "string") yield [path, v];
  else if (Array.isArray(v)) for (let i = 0; i < v.length; i++) yield* strings(v[i], `${path}[${i}]`);
  else if (v && typeof v === "object")
    for (const [k, x] of Object.entries(v)) {
      if (k === "source" || k === "flags" || k === "id" || k === "packId") continue;
      yield* strings(x, path ? `${path}.${k}` : k);
    }
}

function topWhere(path: string): string {
  // "cards[3].body[0]" → "cards[3]"; "meta.score" → "meta"
  const m = /^([a-zA-Z]+(?:\[\d+\])?)/.exec(path);
  return m ? m[1] : path;
}

export function detectFlags(p: PackDraft, warnings: string[]): Flag[] {
  const flags: Flag[] = [...p.flags];
  const add = (f: Flag) => {
    if (!flags.some((x) => x.kind === f.kind && x.reason === f.reason && x.where === f.where)) flags.push(f);
  };

  // legal_review
  if (LEGAL_ITEMS.has(p.itemId)) add({ kind: "legal_review", reason: `item ${p.itemId} (whole item under review)` });
  const legalHits = new Map<string, Set<string>>();
  for (const [path, s] of strings(p, "")) {
    for (const [re, name] of LEGAL_TERMS) {
      if (re.test(s)) {
        const w = topWhere(path);
        if (!legalHits.has(name)) legalHits.set(name, new Set());
        legalHits.get(name)!.add(w);
      }
    }
  }
  for (const [name, wheres] of legalHits) {
    add({ kind: "legal_review", reason: `mentions ${name}`, where: [...wheres].join(", ") });
  }

  // kings_playbook_check: cards and quiz items that name the book…
  p.cards.forEach((c, i) => {
    const text = [c.title, ...c.body, ...c.bullets, c.whatToDo ?? ""].join(" ");
    if (KINGS.test(text)) add({ kind: "kings_playbook_check", reason: "card mentions the King's Playbook", where: `cards[${i}]` });
    // …and odd card labels ("Card:", "Card 5b")
    if (!/^Card \d+:/.test(c.label) || /^Card \d+[a-z]:/.test(c.label))
      add({ kind: "kings_playbook_check", reason: `odd card label "${c.label.replace(/:.*$/, ":")}"`, where: `cards[${i}]` });
  });
  p.quiz.forEach((q, i) => {
    if (KINGS.test([q.question, ...q.options, q.why ?? ""].join(" ")))
      add({ kind: "kings_playbook_check", reason: "quiz item mentions the King's Playbook", where: `quiz[${i}]` });
  });
  // Mentions elsewhere are worth a warning, not a flag.
  for (const [path, s] of strings(p, "")) {
    const w = topWhere(path);
    if (KINGS.test(s) && !/^cards|^quiz/.test(w)) warnings.push(`King's Playbook named in ${w} (not a card or quiz)`);
  }

  // sensitive_story
  const known = KNOWN_SENSITIVE_STORIES[p.id];
  if (known) add({ kind: "sensitive_story", reason: known, where: "story" });

  return flags;
}
