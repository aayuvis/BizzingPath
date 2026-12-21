/**
 * How a card's own words are laid out: the first sentence large, a line someone says as a
 * speech bubble, "(1) … (2) …" as numbered steps. Pure, and it never changes a word:
 * joining the parts gives the paragraph back (tests/unit/lesson.test.ts).
 */
export type Part = { kind: "lead" | "text" | "say"; text: string } | { kind: "steps"; marks: string[]; items: string[] };

const count = (s: string, c: string) => s.split(c).length - 1;

/** Sentences, never cut inside “quotes”. */
export function sentencesOf(para: string): string[] {
  const out: string[] = [];
  let buf = "";
  for (const s of para.trim().split(/(?<=[.?!][”’"]?)(?<!\b(?:Mr|Ms|Mrs|Dr|vs|St|Inc|U\.S|a\.m|p\.m|e\.g|i\.e)\.)\s+(?=[“"A-Z0-9(])/)) {
    buf = buf ? `${buf} ${s}` : s;
    if (count(buf, "“") <= count(buf, "”")) {
      out.push(buf);
      buf = "";
    }
  }
  if (buf) out.push(buf);
  return out;
}

const NUMBERED = /(?:^|\s)(\(?[1-9]\))\s/g;
/** Someone's words from start to finish: “…” and nothing else, long enough to be a line. */
const spoken = (s: string) => /^“[^”]+”[.]?$/.test(s) && s.split(" ").length > 2;

export function shapeOf(body: string[]): Part[] {
  const out: Part[] = [];
  const prose = (t: string) => {
    for (const s of sentencesOf(t)) {
      if (spoken(s)) out.push({ kind: "say", text: s });
      else if (!out.length && s.length <= 130) out.push({ kind: "lead", text: s });
      else if (out.at(-1)?.kind === "text" && out.length > 1 && (out.at(-1) as { text: string }).text.length + s.length < 170) (out.at(-1) as { text: string }).text += ` ${s}`;
      else out.push({ kind: "text", text: s });
    }
  };
  for (const para of body) {
    const marks = [...para.matchAll(NUMBERED)];
    if (marks.length < 3) {
      prose(para);
      continue;
    }
    if (marks[0].index) prose(para.slice(0, marks[0].index));
    out.push({ kind: "steps", marks: marks.map((m) => m[1]), items: marks.map((m, k) => para.slice(m.index + m[0].length, marks[k + 1]?.index).trim()) });
  }
  return out;
}
export const wordsOf = (parts: Part[]) => parts.map((p) => (p.kind === "steps" ? p.items.map((x, k) => `${p.marks[k]} ${x}`).join(" ") : p.text)).join(" ");

/** Which of the two lines is shown first: fixed per line, no favourite side. */
export const afterFirst = (before: string) => [...before].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7) % 2 === 0;
