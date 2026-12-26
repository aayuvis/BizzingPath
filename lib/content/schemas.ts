/**
 * Content schemas — BUILD.md §5.5. One schema per content type; the TS types
 * are inferred from these, so the converter, the validator and the app can
 * never disagree about the shape of a pack.
 *
 * Text fields hold *inline markdown*: **bold**, *italic*, [links](url), with
 * curly quotes and em dashes kept and pandoc escapes removed. Render them with
 * `components/content/Inline.tsx`; never put lesson text in a component.
 */
import { z } from "zod";

export const LENSES = ["IN", "CN", "DE", "JP", "KR", "US"] as const;
export const Lens = z.enum(LENSES);
export type Lens = z.infer<typeof Lens>;

export const LEVELS = ["L0", "L1", "L2", "L3", "L4", "AD"] as const;
export const LevelKey = z.enum(LEVELS);
export type LevelKey = z.infer<typeof LevelKey>;

/** Packs in a level (BUILD.md §5.6). */
export const EXPECTED_PER_LEVEL: Record<LevelKey, number> = {
  L0: 10,
  L1: 12,
  L2: 10,
  L3: 12,
  L4: 12,
  AD: 8,
};
/** Levels written so far. The United States (the owner, 24 Dec 2026) starts with the ground rules; add a level here when its file is in docs/. */
export const writtenFor = (lens: Lens): readonly LevelKey[] => (lens === "US" ? ["L0", "L1", "L2", "L3", "L4"] : LEVELS);
export const expected = (lens: Lens, level: LevelKey) => (writtenFor(lens).includes(level) ? EXPECTED_PER_LEVEL[level] : 0);
export const EXPECTED_TOTAL = LENSES.reduce((n, l) => n + LEVELS.reduce((m, k) => m + expected(l, k), 0), 0);

export const PILLARS = ["Clarity", "Power", "Network", "Execution", "Strategy"] as const;
export const Pillar = z.enum(PILLARS);

export const FLAG_KINDS = [
  "legal_review",
  "kings_playbook_check",
  "sensitive_story",
  "cosmetic",
] as const;
export const FlagKind = z.enum(FLAG_KINDS);

export const Flag = z.object({
  kind: FlagKind,
  /** Why it was raised, e.g. 'mentions "at-will"' or 'item 2.5'. */
  reason: z.string(),
  /** Where in the pack, e.g. "cards[3]" or "quiz[1]". */
  where: z.string().optional(),
});
export type Flag = z.infer<typeof Flag>;

export const Table = z.object({
  columns: z.array(z.string()),
  rows: z.array(z.array(z.string())),
});
export type Table = z.infer<typeof Table>;

/** Something the converter saw but could not place. Never dropped. */
export const Unparsed = z.object({
  section: z.string(),
  text: z.string(),
});

// ───────────────────────────── Framework ─────────────────────────────

export const FrameworkItem = z.object({
  id: z.string(),
  level: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal("AD")]),
  levelKey: LevelKey,
  levelName: z.string(),
  frameworkName: z.string(),
  /** "Rule" | "Habit" | "Move" | "Law" — the word the framework uses. */
  itemNoun: z.string(),
  title: z.string(),
  order: z.number().int(),
  pillar: Pillar.optional(),
  meaning: z.string().optional(),
  bridge: z.partialRecord(Lens, z.string()).optional(),
  skills: z.array(z.string()).min(1),
  signatureRoleplay: z.string(),
  tool: z.string().optional(),
  hardestFor: z.string().optional(),
});
export type FrameworkItem = z.infer<typeof FrameworkItem>;

export const FrameworkLevel = z.object({
  key: LevelKey,
  level: z.union([z.number().int(), z.literal("AD")]),
  name: z.string(),
  frameworkName: z.string(),
  itemNoun: z.string(),
  items: z.array(z.string()),
});

export const Framework = z.object({
  levels: z.array(FrameworkLevel),
  items: z.array(FrameworkItem),
});
export type Framework = z.infer<typeof Framework>;

// ───────────────────────────── Lesson pack ─────────────────────────────

export const Meta = z.object({
  level: z.string().optional(),
  /** Value of the Rule/Habit/Move/Law row, e.g. "0.7 Look the part". */
  item: z.string().optional(),
  itemLabel: z.string().optional(),
  time: z.string().optional(),
  lens: z.string().optional(),
  unlocks: z.string().optional(),
  score: z.string().optional(),
  // Older India packs (v1 template).
  legacyId: z.string().optional(),
  goal: z.string().optional(),
  triggers: z.string().optional(),
  /** Journeys: the framework items a lesson adds to. */
  builds: z.string().optional(),
  extra: z.record(z.string(), z.string()),
});

export const Hook = z.object({
  quote: z.string().nullable(),
  prompt: z.string().nullable(),
  buttons: z.array(z.string()),
});

export const Card = z.object({
  id: z.string(),
  /** Position, 1-based — the label may say otherwise ("Card 5b", "Card:"). */
  n: z.number().int(),
  label: z.string(),
  title: z.string(),
  body: z.array(z.string()),
  bullets: z.array(z.string()),
  whatToDo: z.string().nullable(),
  table: Table.nullable(),
});

export const Compare = z.object({
  kind: z.enum(["back-home", "their-norm", "told"]),
  columns: z.array(z.string()).min(2),
  rows: z.array(z.array(z.string())).min(1),
});

export const Phrase = z.object({
  text: z.string(),
  note: z.string().nullable(),
});

export const BeforeAfter = z.object({
  before: z.string(),
  after: z.string(),
  note: z.string().nullable(),
});

export const Story = z.object({
  title: z.string(),
  body: z.array(z.string()).min(1),
  lesson: z.string().nullable(),
  founderNote: z.string().nullable(),
  /** false only for a founder's own true story, marked "(true)" in the doc's heading */
  composite: z.boolean(),
  videoUrl: z.string().nullable(),
});

export const QuizItem = z
  .object({
    id: z.string(),
    kind: z.enum(["mcq", "truefalse"]),
    question: z.string(),
    options: z.array(z.string()).min(2),
    answerIndex: z.number().int().min(0),
    why: z.string().nullable(),
  })
  .refine((q) => q.answerIndex < q.options.length, {
    message: "answerIndex out of range",
  });

export const RubricRow = z.object({
  area: z.string(),
  /** "What good looks like" — or the top band of a 1/3/5 rubric. */
  good: z.string(),
  /** Band descriptors when the rubric is a 1/3/5 table (India v1 packs). */
  bands: z.record(z.string(), z.string()).nullable(),
});

export const Roleplay = z.object({
  id: z.string(),
  packId: z.string(),
  lens: Lens,
  level: LevelKey,
  itemId: z.string(),
  scene: z.string(),
  goal: z.string(),
  persona: z.string().nullable(),
  twist: z.string().nullable(),
  pass: z.string().nullable(),
  openingLine: z.string().nullable(),
  branches: z.array(z.string()),
  feedbackTemplates: z.string().nullable(),
  rubric: z.array(RubricRow),
  rubricColumns: z.array(z.string()),
  extra: z.record(z.string(), z.string()),
});
export type Roleplay = z.infer<typeof Roleplay>;

export const Drill = z.object({
  text: z.array(z.string()).min(1),
});

export const Assignment = z.object({
  heading: z.string(),
  text: z.array(z.string()).min(1),
});

export const Checkpoint = z.object({
  /** "automatic": measured by the app (India v1 0.4: stop phrases per email). */
  kind: z.enum(["self-rating", "automatic"]),
  question: z.string(),
  scale: z.array(z.string()),
  scaleFromContent: z.boolean(),
  proof: z.string().nullable(),
  note: z.string().nullable(),
});

export const LessonPack = z
  .object({
    id: z.string().regex(/^(IN|CN|DE|JP|KR|US)-(L[0-4]|AD)-(\d\.\d{1,2}|A\d|[MUHW]\d{1,2})$/),
    lens: Lens,
    level: LevelKey,
    itemId: z.string(),
    title: z.string(),
    meta: Meta,
    hook: Hook,
    cards: z.array(Card).min(3),
    compare: Compare.nullable(),
    phrasesHeading: z.string(),
    phrases: z.array(Phrase),
    beforeAfter: z.array(BeforeAfter),
    story: Story,
    quiz: z.array(QuizItem).min(3),
    roleplay: Roleplay.nullable(),
    drill: Drill.nullable(),
    dailyDrillsHeading: z.string(),
    dailyDrills: z.array(z.string()).min(1),
    assignment: Assignment,
    checkpoint: Checkpoint,
    /** True for the screens that say "Things nobody tells you, said privately." (§6.4). */
    privateScreens: z.boolean(),
    gaps: z.array(z.string()),
    unparsed: z.array(Unparsed),
    source: z.object({
      file: z.string(),
      headingLine: z.number().int(),
      heading: z.string(),
      /** The India v1 packs carry their v1 number; v2 is `itemId`. */
      v1Number: z.string().nullable(),
    }),
    flags: z.array(Flag),
  })
  .refine((p) => (p.roleplay === null) !== (p.drill === null), {
    message: "a pack has exactly one of roleplay or drill",
  })
  // §5.5 minimums. A pack may fall short only where the doc has nothing, and
  // then the shortfall must be recorded in gaps[] — never silent.
  .superRefine((p, ctx) => {
    const gap = (k: string) => p.gaps.some((g) => g.startsWith(k));
    if (p.phrases.length < 3 && !gap("phrases")) ctx.addIssue({ code: "custom", path: ["phrases"], message: "fewer than 3 phrases and no gap recorded" });
    if (p.beforeAfter.length < 1 && !gap("beforeAfter")) ctx.addIssue({ code: "custom", path: ["beforeAfter"], message: "no before/after and no gap recorded" });
    if (p.roleplay && !p.roleplay.persona && !gap("roleplay.persona")) ctx.addIssue({ code: "custom", path: ["roleplay", "persona"], message: "no persona and no gap recorded" });
    if (p.roleplay && !p.roleplay.rubric.length && !gap("roleplay.rubric")) ctx.addIssue({ code: "custom", path: ["roleplay", "rubric"], message: "no rubric and no gap recorded" });
    if (p.checkpoint.kind === "self-rating" && p.checkpoint.scale.length < 2) ctx.addIssue({ code: "custom", path: ["checkpoint", "scale"], message: "a self-rating needs a scale" });
  });
export type LessonPack = z.infer<typeof LessonPack>;

export const PackIndexEntry = z.object({
  id: z.string(),
  lens: Lens,
  level: LevelKey,
  itemId: z.string(),
  title: z.string(),
  flags: z.array(FlagKind),
  warnings: z.number().int(),
});
export const PackIndex = z.array(PackIndexEntry);
export type PackIndexEntry = z.infer<typeof PackIndexEntry>;

// ───────────────────────────── Word Lab ─────────────────────────────

export const WordEntry = z.object({
  id: z.string(),
  word: z.string(),
  definition: z.string(),
  example: z.string(),
  audioUrl: z.string().optional(),
  level: z.union([z.number().int(), z.literal("AD")]),
  lens: Lens.optional(),
  tags: z.array(z.string()),
});
export type WordEntry = z.infer<typeof WordEntry>;
