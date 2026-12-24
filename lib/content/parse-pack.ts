/**
 * One lesson pack (`## Lesson …` up to the next `## `) → LessonPack.
 * Rules are BUILD.md §5.3. Every block a parser does not consume goes to
 * `unparsed[]`, and every oddity becomes a warning — text is never dropped.
 */
import { tokenize, blockText, stripWrap, type Block, type ListItem } from "./blocks";
import type { Lens, LevelKey } from "./schemas";

export interface PackDraft {
  id: string;
  lens: Lens;
  level: LevelKey;
  itemId: string;
  title: string;
  meta: Record<string, unknown> & { extra: Record<string, string> };
  hook: { quote: string | null; prompt: string | null; buttons: string[] };
  cards: CardDraft[];
  compare: { kind: "back-home" | "their-norm" | "told"; columns: string[]; rows: string[][] } | null;
  phrasesHeading: string;
  phrases: { text: string; note: string | null }[];
  beforeAfter: { before: string; after: string; note: string | null }[];
  story: {
    title: string;
    body: string[];
    lesson: string | null;
    founderNote: string | null;
    composite: boolean;
    videoUrl: string | null;
  } | null;
  quiz: QuizDraft[];
  roleplay: RoleplayDraft | null;
  drill: { text: string[] } | null;
  dailyDrillsHeading: string;
  dailyDrills: string[];
  assignment: { heading: string; text: string[] } | null;
  checkpoint: {
    kind: "self-rating" | "automatic";
    question: string;
    scale: string[];
    scaleFromContent: boolean;
    proof: string | null;
    note: string | null;
  } | null;
  privateScreens: boolean;
  /** Content the doc does not have. Recorded, reported, never filled in. */
  gaps: string[];
  unparsed: { section: string; text: string }[];
  source: { file: string; headingLine: number; heading: string; v1Number: string | null };
  flags: { kind: "legal_review" | "kings_playbook_check" | "sensitive_story" | "cosmetic"; reason: string; where?: string }[];
}

interface CardDraft {
  id: string;
  n: number;
  label: string;
  title: string;
  body: string[];
  bullets: string[];
  whatToDo: string | null;
  table: { columns: string[]; rows: string[][] } | null;
}

interface QuizDraft {
  id: string;
  kind: "mcq" | "truefalse";
  question: string;
  options: string[];
  answerIndex: number;
  why: string | null;
}

export interface RoleplayDraft {
  id: string;
  packId: string;
  lens: Lens;
  level: LevelKey;
  itemId: string;
  scene: string;
  goal: string;
  persona: string | null;
  twist: string | null;
  pass: string | null;
  openingLine: string | null;
  branches: string[];
  feedbackTemplates: string | null;
  rubric: { area: string; good: string; bands: Record<string, string> | null }[];
  rubricColumns: string[];
  extra: Record<string, string>;
}

export interface ParseResult {
  pack: PackDraft;
  warnings: string[];
  /** Hard errors: the build fails on any. */
  errors: string[];
}

export interface PackInput {
  file: string; // repo-relative path
  lens: Lens;
  level: LevelKey;
  itemId: string;
  v1Number: string | null;
  title: string;
  heading: string;
  headingLine: number; // 1-based
  lines: string[]; // the lines after the ## heading, up to the next ##
}

// ───────────────────────────── helpers ─────────────────────────────

/** Strip a leading bold or plain label "Label:" → [label, rest]. */
function takeLabel(text: string): [string, string] | null {
  // **Label:** rest   |   **Label**: rest   |   Label: rest   |   *Label:* rest
  const m =
    /^\*\*([^*]+?):\*\*\s*(.*)$/s.exec(text) ||
    /^\*\*([^*]+?)\*\*:\s*(.*)$/s.exec(text) ||
    /^\*([^*]+?):\*\s*(.*)$/s.exec(text) ||
    /^([A-Z][A-Za-z’' ()0-9-]{0,40}?):\s+(.*)$/s.exec(text);
  return m ? [m[1].trim(), m[2].trim()] : null;
}

function stripQuotes(s: string): string {
  const t = s.trim();
  const pairs: [string, string][] = [
    ["“", "”"],
    ['"', '"'],
  ];
  for (const [a, b] of pairs) {
    if (t.startsWith(a) && t.endsWith(b) && t.length > 2) {
      const inner = t.slice(a.length, -b.length);
      // only strip when the quote is one pair around the whole string
      if (!inner.includes(b)) return inner;
    }
  }
  return t;
}

const LEVEL_NUM: Record<LevelKey, string> = { L0: "0", L1: "1", L2: "2", L3: "3", L4: "4", AD: "A" };

// ───────────────────────────── section parsers ─────────────────────────────

type Ctx = {
  packId: string;
  warnings: string[];
  errors: string[];
  unparsed: { section: string; text: string }[];
};

function leftover(ctx: Ctx, section: string, b: Block) {
  ctx.unparsed.push({ section, text: blockText(b) });
}

const META_KEYS: Record<string, string> = {
  level: "level",
  time: "time",
  lens: "lens",
  unlocks: "unlocks",
  score: "score",
  id: "legacyId",
  goal: "goal",
  triggers: "triggers",
  builds: "builds",
};
const ITEM_KEYS = new Set(["rule", "habit", "move", "law"]);

function parseMeta(blocks: Block[], ctx: Ctx) {
  const meta: Record<string, unknown> & { extra: Record<string, string> } = { extra: {} };
  for (const b of blocks) {
    if (b.type !== "table") {
      leftover(ctx, "Meta", b);
      continue;
    }
    for (const row of b.rows) {
      const [field = "", value = "", ...more] = row;
      if (more.some((x) => x)) ctx.warnings.push(`Meta row "${field}" has more than two cells`);
      const key = field.toLowerCase().trim();
      if (ITEM_KEYS.has(key)) {
        meta.item = value;
        meta.itemLabel = field;
      } else if (META_KEYS[key]) meta[META_KEYS[key]] = value;
      else {
        meta.extra[field] = value;
        ctx.warnings.push(`Meta: unknown field "${field}" kept in meta.extra`);
      }
    }
  }
  return meta;
}

function parseHook(blocks: Block[], ctx: Ctx) {
  const hook = { quote: null as string | null, prompt: null as string | null, buttons: [] as string[] };
  for (const b of blocks) {
    if (b.type === "quote" && hook.quote === null) {
      hook.quote = b.text;
      continue;
    }
    if (b.type === "para") {
      const m = /^Prompt(?: on screen)?:\s*(.*?)\s*Buttons:\s*(.*)$/s.exec(b.text);
      if (m) {
        hook.prompt = stripWrap(m[1], "*");
        hook.buttons = m[2]
          .replace(/\.\s*$/, "")
          .split(/\s+\/\s+/)
          .map((x) => x.trim())
          .filter(Boolean);
        continue;
      }
    }
    leftover(ctx, "Hook", b);
  }
  if (!hook.quote) ctx.warnings.push("Hook: no quote");
  if (!hook.prompt) ctx.warnings.push("Hook: no prompt/buttons line");
  return hook;
}

const CARD_HEAD = /^\*\*(Card(?:\s+(\d+[a-z]?))?\s*:\s*([^*]+?))\*\*\s*(.*)$/s;

function parseCards(blocks: Block[], ctx: Ctx): CardDraft[] {
  const cards: CardDraft[] = [];
  let cur: CardDraft | null = null;
  const takeWhatToDo = (c: CardDraft, text: string): boolean => {
    const m = /^(?:\*\*)?What to do:(?:\*\*)?\s*(.*)$/s.exec(text);
    if (!m) return false;
    if (c.whatToDo) {
      ctx.warnings.push(`Card ${c.n}: two "What to do" lines; the second kept as a bullet`);
      return false;
    }
    c.whatToDo = m[1];
    return true;
  };
  for (const b of blocks) {
    if (b.type === "para") {
      const m = CARD_HEAD.exec(b.text);
      if (m) {
        const n = cards.length + 1;
        const label = m[1].trim();
        cur = {
          id: `${ctx.packId}-c${n}`,
          n,
          label,
          title: m[3].trim(),
          body: m[4] ? [m[4]] : [],
          bullets: [],
          whatToDo: null,
          table: null,
        };
        if (!m[2]) ctx.warnings.push(`Card ${n}: unnumbered label "${label}"`);
        else if (m[2] !== String(n)) ctx.warnings.push(`Card ${n}: label says "${label}"`);
        cards.push(cur);
        continue;
      }
      if (cur) {
        if (!takeWhatToDo(cur, b.text)) cur.body.push(b.text);
        continue;
      }
    }
    if (cur && b.type === "list") {
      for (const it of b.items) {
        if (!takeWhatToDo(cur, it.text)) cur.bullets.push(it.text);
        for (const ch of it.children) leftover(ctx, `Lesson cards / ${cur.label}`, ch);
      }
      continue;
    }
    if (cur && b.type === "table") {
      if (cur.table) ctx.warnings.push(`Card ${cur.n}: second table moved to unparsed`);
      else {
        cur.table = { columns: b.columns, rows: b.rows };
        continue;
      }
    }
    leftover(ctx, "Lesson cards", b);
  }
  if (cards.length < 5 || cards.length > 8) ctx.warnings.push(`Lesson cards: ${cards.length} cards (5–8 is usual)`);
  return cards;
}

function parseCompare(blocks: Block[], ctx: Ctx, kind: "back-home" | "their-norm" | "told", section: string) {
  let compare: PackDraft["compare"] = null;
  for (const b of blocks) {
    if (b.type === "table" && !compare) {
      compare = { kind, columns: b.columns, rows: b.rows };
      if (b.columns.length !== 2 && b.columns.length !== 4)
        ctx.warnings.push(`${section}: ${b.columns.length}-column table`);
      continue;
    }
    leftover(ctx, section, b);
  }
  return compare;
}

function parsePhrase(text: string): { text: string; note: string | null } {
  const t = text.trim();
  if (t.startsWith("“")) {
    const end = t.lastIndexOf("”");
    if (end > 0) {
      const inner = t.slice(1, end);
      let rest = t.slice(end + 1).trim();
      if (!rest) return { text: inner, note: null };
      // a parenthetical or a dash-note after the quote
      rest = rest.replace(/^[—–-]\s*/, "");
      const pm = /^\((.*)\)\.?$/s.exec(rest);
      return { text: inner, note: pm ? pm[1].trim() : rest };
    }
  }
  return { text: stripQuotes(t), note: null };
}

function parsePhrases(blocks: Block[], ctx: Ctx, section: string) {
  const phrases: { text: string; note: string | null }[] = [];
  for (const b of blocks) {
    if (b.type === "list") {
      for (const it of b.items) {
        phrases.push(parsePhrase(it.text));
        for (const ch of it.children) leftover(ctx, section, ch);
      }
      continue;
    }
    leftover(ctx, section, b);
  }
  if (phrases.length < 5) ctx.warnings.push(`${section}: ${phrases.length} phrases (5+ is usual)`);
  return phrases;
}

function parseBeforeAfterItem(raw: string): { before: string; after: string; note: string | null } | null {
  // Remove bold around the labels: **Before:** / **After:** / **Why:**
  const t = raw.replace(/\*\*(Before|After|Why):\*\*/g, "$1:").replace(/\*\*(Before|After|Why)\*\*:/g, "$1:");
  // "After:" may carry a note: "After (AI-tuned): …"
  const m = /^Before:\s*(.*?)\s*After(?:\s*\(([^)]*)\))?:\s*(.*?)(?:\s*Why:\s*(.*))?$/s.exec(t);
  if (!m) return null;
  const notes = [m[2] && `After: ${m[2].trim()}`, m[4]?.trim()].filter(Boolean);
  return { before: m[1].trim(), after: m[3].trim(), note: notes.length ? notes.join(" · ") : null };
}

function parseBeforeAfter(blocks: Block[], ctx: Ctx) {
  const out: { before: string; after: string; note: string | null }[] = [];
  for (const b of blocks) {
    const items: string[] =
      b.type === "list" ? b.items.map((i) => i.text) : b.type === "para" ? [b.text] : [];
    if (!items.length) {
      leftover(ctx, "Before and after", b);
      continue;
    }
    for (const it of items) {
      const p = parseBeforeAfterItem(it);
      if (p) out.push(p);
      else ctx.unparsed.push({ section: "Before and after", text: it });
    }
    if (b.type === "list") for (const it of b.items) for (const ch of it.children) leftover(ctx, "Before and after", ch);
  }
  return out;
}

function parseStory(title: string, blocks: Block[], ctx: Ctx): PackDraft["story"] {
  const story = {
    title: title.replace(/\s*\((?:composite|true)\)\s*$/i, "").trim(),
    body: [] as string[],
    lesson: null as string | null,
    founderNote: null as string | null,
    composite: !/\(true\)\s*$/i.test(title),
    videoUrl: null as string | null,
  };
  for (const b of blocks) {
    if (b.type === "para") {
      const lm = /^\*\*Lesson:\*\*\s*(.*)$/s.exec(b.text);
      if (lm) {
        story.lesson = lm[1];
        continue;
      }
      const fm = /^\*\*Founder note[^*]*\*\*\s*(.*)$/s.exec(b.text);
      if (fm) {
        story.founderNote = b.text.replace(/^\*\*/, "").replace(/\*\*/, "");
        continue;
      }
      story.body.push(b.text);
      continue;
    }
    leftover(ctx, "Story", b);
  }
  if (!story.lesson) ctx.warnings.push("Story: no **Lesson:** line");
  return story;
}

/**
 * True/false and yes/no items. The answer sits in a closing parenthetical
 * that carries the ✓ and may explain itself:
 *   "True or false: … (True ✓)"   "(False; it’s normal, within reason ✓)"
 *   "(False ✓, if you bring options)"   "Is … fine? (Yes; it is legally protected ✓)"
 */
const TF = /^(True or false:\s*)?(.*?)\s*\(((True|False|Yes|No)\b[^()]*✓[^()]*)\)\s*\.?$/s;

function parseBinary(t: string): { question: string; options: string[]; answerIndex: number; why: string | null } | null {
  const m = TF.exec(t);
  if (!m) return null;
  const [, tfPrefix, question, inner, answer] = m;
  // A yes/no answer only counts when the text is not an a/b/c list.
  if (!tfPrefix && !/^(Yes|No)$/.test(answer)) return null;
  if (/\(a\)\s/.test(question)) return null;
  const options = answer === "Yes" || answer === "No" ? ["Yes", "No"] : ["True", "False"];
  const why = inner
    .slice(answer.length)
    .replace(/✓/g, "")
    .replace(/^\s*[;,:—–-]\s*/, "")
    .replace(/\s+/g, " ")
    .replace(/\s*[;,]\s*$/, "")
    .trim();
  return { question, options, answerIndex: options.indexOf(answer), why: why || null };
}

function parseQuizItem(it: ListItem, idx: number, ctx: Ctx): QuizDraft | null {
  const id = `${ctx.packId}-q${idx + 1}`;
  const t = it.text;

  // True / false
  const bin = parseBinary(t);
  if (bin) {
    for (const c of it.children) leftover(ctx, `Quiz ${idx + 1}`, c);
    return { id, kind: "truefalse", ...bin };
  }

  // Format B: nested A.–D. bullets, bold + (Correct), *Why:* bullet
  const sub = it.children.find((c) => c.type === "list");
  if (sub && sub.type === "list") {
    const options: string[] = [];
    let answer = -1;
    let correctCount = 0;
    let why: string | null = null;
    for (const s of sub.items) {
      const wm = /^\*Why:\*\s*(.*)$/s.exec(s.text) || /^\*\*Why:\*\*\s*(.*)$/s.exec(s.text);
      if (wm) {
        why = wm[1];
        continue;
      }
      const om = /^([A-D])\.\s*(.*)$/s.exec(s.text);
      if (!om) {
        ctx.unparsed.push({ section: `Quiz ${idx + 1}`, text: s.text });
        continue;
      }
      let body = om[2].trim();
      if (/\(Correct\)\s*$/.test(body)) {
        correctCount++;
        answer = options.length;
        body = body.replace(/\s*\(Correct\)\s*$/, "");
        body = stripWrap(body, "**");
      }
      options.push(stripQuotes(body) === body ? body : body);
    }
    for (const c of it.children) if (c !== sub) leftover(ctx, `Quiz ${idx + 1}`, c);
    if (correctCount !== 1) {
      ctx.errors.push(`Quiz ${idx + 1}: ${correctCount} correct answers`);
      return null;
    }
    return { id, kind: "mcq", question: t, options, answerIndex: answer, why };
  }

  // Format A: inline (a) … (b) … ✓
  const first = t.search(/\(a\)\s/);
  if (first < 0) {
    ctx.errors.push(`Quiz ${idx + 1}: no options found in "${t.slice(0, 60)}…"`);
    return null;
  }
  const question = t.slice(0, first).trim();
  const rest = t.slice(first);
  const parts = rest.split(/\(([a-f])\)\s+/).filter((x) => x !== "");
  // parts = [a, text, b, text, …]
  const options: string[] = [];
  let answer = -1;
  let count = 0;
  let why: string | null = null;
  for (let k = 0; k < parts.length; k += 2) {
    let body = (parts[k + 1] ?? "").trim();
    // A trailing "Why:" may follow the last option.
    const wm = /\s*(?:\*\*)?Why:(?:\*\*)?\s*(.*)$/s.exec(body);
    if (wm) {
      why = wm[1].trim();
      body = body.slice(0, wm.index).trim();
    }
    if (body.includes("✓")) {
      count++;
      answer = options.length;
      body = body.replace(/\s*✓\s*/g, " ").trim();
    }
    options.push(body);
  }
  for (const c of it.children) leftover(ctx, `Quiz ${idx + 1}`, c);
  if (count !== 1) {
    ctx.errors.push(`Quiz ${idx + 1}: ${count} correct answers`);
    return null;
  }
  return { id, kind: "mcq", question, options, answerIndex: answer, why };
}

function parseQuiz(blocks: Block[], ctx: Ctx): QuizDraft[] {
  const out: QuizDraft[] = [];
  for (const b of blocks) {
    if (b.type === "list" && b.ordered) {
      for (const it of b.items) {
        const q = parseQuizItem(it, out.length, ctx);
        if (q) out.push(q);
      }
      continue;
    }
    leftover(ctx, "Quiz", b);
  }
  return out;
}

const RP_KEYS: Record<string, keyof RoleplayDraft> = {
  scene: "scene",
  scenario: "scene",
  goal: "goal",
  "your goal": "goal",
  persona: "persona",
  "ai persona": "persona",
  twist: "twist",
  pass: "pass",
  "opening line": "openingLine",
  "feedback templates": "feedbackTemplates",
};

function parseRoleplay(blocks: Block[], ctx: Ctx, base: Omit<RoleplayDraft, "scene" | "goal" | "persona" | "twist" | "pass" | "openingLine" | "branches" | "feedbackTemplates" | "rubric" | "rubricColumns" | "extra">): RoleplayDraft | null {
  const rp: RoleplayDraft = {
    ...base,
    scene: "",
    goal: "",
    persona: null,
    twist: null,
    pass: null,
    openingLine: null,
    branches: [],
    feedbackTemplates: null,
    rubric: [],
    rubricColumns: [],
    extra: {},
  };
  for (const b of blocks) {
    if (b.type === "list") {
      for (const it of b.items) {
        const lab = takeLabel(it.text);
        if (!lab) {
          ctx.unparsed.push({ section: "Role-play", text: it.text });
          continue;
        }
        const [label, value] = lab;
        const key = label.toLowerCase();
        if (key === "branches") {
          for (const ch of it.children) {
            if (ch.type === "list") rp.branches.push(...ch.items.map((x) => x.text));
            else leftover(ctx, "Role-play / Branches", ch);
          }
          if (value) rp.branches.unshift(value);
          continue;
        }
        if (key.startsWith("scoring")) {
          // the scoring table follows as its own block
          if (value) rp.extra[label] = value;
          for (const ch of it.children) leftover(ctx, "Role-play / Scoring", ch);
          continue;
        }
        const field = RP_KEYS[key];
        if (field) (rp as unknown as Record<string, unknown>)[field] = value;
        else {
          rp.extra[label] = value;
          ctx.warnings.push(`Role-play: label "${label}" kept in extra`);
        }
        for (const ch of it.children) leftover(ctx, `Role-play / ${label}`, ch);
      }
      continue;
    }
    if (b.type === "table" && rp.rubric.length === 0) {
      rp.rubricColumns = b.columns;
      const cols = b.columns.map((c) => c.toLowerCase());
      const bandCols = cols.map((c, i) => (/^\d+$/.test(c) ? i : -1)).filter((i) => i >= 0);
      for (const row of b.rows) {
        if (bandCols.length) {
          const bands: Record<string, string> = {};
          for (const i of bandCols) bands[b.columns[i]] = row[i] ?? "";
          rp.rubric.push({ area: row[0], good: row[bandCols[bandCols.length - 1]] ?? "", bands });
        } else {
          rp.rubric.push({ area: row[0], good: row.slice(1).join(" — "), bands: null });
          if (row.length > 2) ctx.warnings.push(`Role-play rubric row "${row[0]}" has ${row.length} cells`);
        }
      }
      continue;
    }
    if (b.type === "para") {
      const lab = takeLabel(b.text);
      if (lab) {
        const field = RP_KEYS[lab[0].toLowerCase()];
        if (field) {
          (rp as unknown as Record<string, unknown>)[field] = lab[1];
          continue;
        }
      }
    }
    leftover(ctx, "Role-play", b);
  }
  for (const f of ["scene", "goal"] as const) if (!rp[f]) ctx.errors.push(`Role-play: no ${f}`);
  if (!rp.twist) ctx.warnings.push("Role-play: no twist");
  if (!rp.pass) ctx.warnings.push("Role-play: no pass line");
  return rp;
}

function parseOrdered(blocks: Block[], ctx: Ctx, section: string): string[] {
  const out: string[] = [];
  for (const b of blocks) {
    if (b.type === "list") {
      for (const it of b.items) {
        out.push(it.text);
        for (const ch of it.children) leftover(ctx, section, ch);
      }
      continue;
    }
    leftover(ctx, section, b);
  }
  return out;
}

function parseParas(blocks: Block[], ctx: Ctx, section: string): string[] {
  const out: string[] = [];
  for (const b of blocks) {
    if (b.type === "para") out.push(b.text);
    else leftover(ctx, section, b);
  }
  return out;
}

const SCALE_HINT = /\(([^()]*(?:\/|\bto\b|–|-)[^()]*)\)\s*[?.]?\s*$/;

function parseScale(s: string): string[] | null {
  const range = /^(\d+)\s*(?:to|–|-)\s*(\d+)$/.exec(s.trim());
  if (range) {
    const [a, b] = [Number(range[1]), Number(range[2])];
    if (b > a && b - a <= 10) return Array.from({ length: b - a + 1 }, (_, i) => String(a + i));
  }
  const opts = s.split(/\s*\/\s*/).map((x) => x.trim()).filter(Boolean);
  return opts.length >= 2 ? opts : null;
}

function parseCheckpoint(blocks: Block[], ctx: Ctx): PackDraft["checkpoint"] {
  let cp: PackDraft["checkpoint"] = null;
  for (const b of blocks) {
    if (b.type === "para" && !cp) {
      const m = /^(?:\*\*)?Self-rating(?:\s*\(([^)]*)\))?:(?:\*\*)?\s*(.*?)(?:\s*(?:\*\*)?Proof:(?:\*\*)?\s*(.*))?$/s.exec(b.text);
      if (m) {
        let question = m[2].trim();
        let scale: string[] | null = m[1] ? parseScale(m[1]) : null;
        let note: string | null = null;
        if (!scale) {
          const sh = SCALE_HINT.exec(question);
          if (sh) {
            const parsed = parseScale(sh[1]);
            if (parsed) {
              scale = parsed;
              question = question.slice(0, sh.index).trim();
            }
          }
        }
        // India v1: `“question” Re-asked in 30 days …`
        const qm = /^(“[^”]+”)\s*(.+)$/s.exec(question);
        if (qm) {
          question = qm[1];
          note = qm[2];
        }
        cp = {
          kind: "self-rating",
          question: stripQuotes(question),
          scale: scale ?? ["1", "2", "3", "4", "5"],
          scaleFromContent: !!scale,
          proof: m[3]?.trim() || null,
          note,
        };
        continue;
      }
    }
    if (b.type === "para" && !cp) {
      // India v1 0.4: "Automatic: average stop phrases per email … Target: zero."
      const am = /^Automatic:\s*(.*?)(?:\s*Target:\s*(.*))?$/s.exec(b.text);
      if (am) {
        cp = { kind: "automatic", question: am[1].trim(), scale: [], scaleFromContent: true, proof: null, note: am[2] ? `Target: ${am[2].trim()}` : null };
        continue;
      }
    }
    leftover(ctx, "Checkpoint", b);
  }
  if (!cp) ctx.errors.push("Checkpoint: no Self-rating line");
  else if (cp.kind === "self-rating" && !cp.proof) ctx.warnings.push("Checkpoint: no Proof");
  return cp;
}

// ───────────────────────────── the pack ─────────────────────────────

export function parsePack(input: PackInput): ParseResult {
  const packId = `${input.lens}-${input.level}-${input.itemId}`;
  const ctx: Ctx = { packId, warnings: [], errors: [], unparsed: [] };

  // Split into ### sections
  const sections: { heading: string; line: number; lines: string[] }[] = [];
  const intro: string[] = [];
  for (let i = 0; i < input.lines.length; i++) {
    const l = input.lines[i];
    const m = /^###\s+(.*)$/.exec(l);
    if (m) sections.push({ heading: m[1].trim(), line: input.headingLine + 1 + i, lines: [] });
    else if (sections.length) sections[sections.length - 1].lines.push(l);
    else intro.push(l);
  }
  for (const b of tokenize(intro, input.headingLine + 1)) leftover(ctx, "(before Meta)", b);

  const draft: PackDraft = {
    id: packId,
    lens: input.lens,
    level: input.level,
    itemId: input.itemId,
    title: input.title,
    meta: { extra: {} },
    hook: { quote: null, prompt: null, buttons: [] },
    cards: [],
    compare: null,
    phrasesHeading: "",
    phrases: [],
    beforeAfter: [],
    story: null,
    quiz: [],
    roleplay: null,
    drill: null,
    dailyDrillsHeading: "",
    dailyDrills: [],
    assignment: null,
    checkpoint: null,
    privateScreens: input.itemId === "0.7",
    gaps: [],
    unparsed: ctx.unparsed,
    source: { file: input.file, headingLine: input.headingLine, heading: input.heading, v1Number: input.v1Number },
    flags: [],
  };

  const seen = new Set<string>();
  for (const s of sections) {
    const blocks = tokenize(s.lines, s.line + 1);
    const h = s.heading;
    const hk = h.toLowerCase().replace(/’/g, "'");
    const once = (key: string) => {
      if (seen.has(key)) ctx.warnings.push(`Section "${h}" appears twice`);
      seen.add(key);
    };
    if (hk === "meta") {
      once("meta");
      draft.meta = parseMeta(blocks, ctx);
    } else if (hk.startsWith("hook")) {
      once("hook");
      draft.hook = parseHook(blocks, ctx);
    } else if (hk === "lesson cards") {
      once("cards");
      draft.cards = parseCards(blocks, ctx);
    } else if (hk === "back home vs here") {
      once("compare");
      draft.compare = parseCompare(blocks, ctx, "back-home", h);
    } else if (hk === "their norm vs yours") {
      once("compare");
      draft.compare = parseCompare(blocks, ctx, "their-norm", h);
    } else if (hk === "what you're told vs what works") {
      once("compare");
      draft.compare = parseCompare(blocks, ctx, "told", h);
    } else if (hk.startsWith("phrase bank")) {
      once("phrases");
      draft.phrasesHeading = h;
      if (h !== "Phrase bank") {
        draft.flags.push({ kind: "cosmetic", reason: `Phrase bank heading reads "${h}"` });
        ctx.warnings.push(`Phrase bank heading variant "${h}"`);
      }
      draft.phrases = parsePhrases(blocks, ctx, h);
    } else if (hk === "before and after") {
      once("beforeAfter");
      draft.beforeAfter = parseBeforeAfter(blocks, ctx);
    } else if (hk.startsWith("story:")) {
      once("story");
      draft.story = parseStory(h.slice("story:".length).trim(), blocks, ctx);
    } else if (hk === "quiz") {
      once("quiz");
      draft.quiz = parseQuiz(blocks, ctx);
    } else if (hk === "role-play") {
      once("roleplay");
      draft.roleplay = parseRoleplay(blocks, ctx, {
        id: `${packId}-rp`,
        packId,
        lens: input.lens,
        level: input.level,
        itemId: input.itemId,
      });
    } else if (hk === "drill") {
      once("roleplay");
      const text = parseParas(blocks, ctx, "Drill");
      draft.drill = { text };
    } else if (hk.startsWith("daily drills")) {
      once("dailyDrills");
      draft.dailyDrillsHeading = h;
      draft.dailyDrills = parseOrdered(blocks, ctx, h);
      if (draft.dailyDrills.length < 3) ctx.warnings.push(`${h}: ${draft.dailyDrills.length} drills (3+ is usual)`);
    } else if (hk === "this week's assignment" || hk === "this week's challenge") {
      once("assignment");
      draft.assignment = { heading: h, text: parseParas(blocks, ctx, h) };
    } else if (hk === "checkpoint") {
      once("checkpoint");
      draft.checkpoint = parseCheckpoint(blocks, ctx);
    } else {
      ctx.warnings.push(`Unknown section "${h}" kept in unparsed`);
      for (const b of blocks) leftover(ctx, h, b);
    }
  }

  // Missing sections
  const required: [string, string][] = [
    ["meta", "Meta"],
    ["hook", "Hook"],
    ["cards", "Lesson cards"],
    ["phrases", "Phrase bank"],
    ["beforeAfter", "Before and after"],
    ["story", "Story"],
    ["quiz", "Quiz"],
    ["roleplay", "Role-play or Drill"],
    ["dailyDrills", "Daily drills"],
    ["assignment", "This week's assignment"],
    ["checkpoint", "Checkpoint"],
  ];
  // Sections a pack can play without, if the doc says nothing: recorded as gaps.
  const gappable = new Set(["phrases", "beforeAfter"]);
  for (const [k, name] of required)
    if (!seen.has(k)) {
      if (gappable.has(k)) ctx.warnings.push(`Missing section: ${name} (recorded as a gap)`);
      else ctx.errors.push(`Missing section: ${name}`);
    }
  if (draft.phrases.length < 3) draft.gaps.push(`phrases: ${draft.phrases.length} (3+ expected)`);
  if (draft.beforeAfter.length < 1) draft.gaps.push("beforeAfter: none");
  if (draft.cards.length < 3) ctx.errors.push(`Lesson cards: ${draft.cards.length} (3+ required)`);
  if (draft.quiz.length < 3) ctx.errors.push(`Quiz: ${draft.quiz.length} items (3+ required)`);
  if (draft.roleplay && !draft.roleplay.persona) draft.gaps.push("roleplay.persona: none (pick from _personas, §7.2)");
  if (draft.roleplay && !draft.roleplay.rubric.length) draft.gaps.push("roleplay.rubric: no scoring table");
  if (!seen.has("compare")) ctx.warnings.push("Missing section: Back home vs here (compare = null)");

  // The heading's item and the Meta row should agree.
  const metaItem = typeof draft.meta.item === "string" ? draft.meta.item : "";
  const metaNum = /^(\d\.\d{1,2}|A\d)\b/.exec(metaItem)?.[1];
  if (metaNum && metaNum !== input.itemId)
    ctx.warnings.push(`Meta says item ${metaNum}, heading says ${input.itemId}`);
  if (!/^[MUHW]/.test(input.itemId) && !input.itemId.startsWith(LEVEL_NUM[input.level]))
    ctx.errors.push(`Item ${input.itemId} does not belong to level ${input.level}`);

  if (!draft.unparsed.length) {
    // nothing to say
  } else ctx.warnings.push(`${draft.unparsed.length} unparsed block(s)`);

  return { pack: draft, warnings: ctx.warnings, errors: ctx.errors };
}
