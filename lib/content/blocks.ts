/**
 * A small, deterministic block tokenizer for the pandoc-exported lesson
 * markdown. It knows exactly four block types — paragraph, list, table,
 * quote — which is all the lesson docs use. Anything else falls through as a
 * paragraph, so no text is ever lost.
 */

export type Block =
  | { type: "para"; text: string; line: number }
  | { type: "quote"; text: string; line: number }
  | { type: "table"; columns: string[]; rows: string[][]; line: number }
  | { type: "list"; ordered: boolean; items: ListItem[]; line: number };

export interface ListItem {
  /** The item's own text (first paragraph, continuation lines joined). */
  text: string;
  /** Blocks nested under the item (sub-lists, extra paragraphs). */
  children: Block[];
  /** The number for an ordered item. */
  n?: number;
}

const BULLET = /^- (.*)$/;
const ORDERED = /^(\d+)\.\s+(.*)$/;

/** Pandoc escapes: `\$` → `$`, `\#` → `#`, `\*` stays meaningful as `*`… */
export function unescapePandoc(s: string): string {
  return s.replace(/\\([$#&_~^\\[\]()<>|`'"!.+\-*])/g, (_, c: string) => {
    // A literal asterisk would be read as emphasis by our inline renderer:
    // keep it escaped so the renderer prints it as a character.
    return c === "*" ? "\\*" : c;
  });
}

function clean(s: string): string {
  return unescapePandoc(s.replace(/\s+/g, " ").trim());
}

function splitRow(line: string): string[] {
  let t = line.trim();
  if (t.startsWith("|")) t = t.slice(1);
  if (t.endsWith("|") && !t.endsWith("\\|")) t = t.slice(0, -1);
  const cells: string[] = [];
  let cur = "";
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (ch === "\\" && t[i + 1] === "|") {
      cur += "|";
      i++;
    } else if (ch === "|") {
      cells.push(cur);
      cur = "";
    } else cur += ch;
  }
  cells.push(cur);
  return cells.map(clean);
}

const isSep = (cells: string[]) => cells.every((c) => /^:?-{2,}:?$/.test(c) || c === "");

function indentOf(line: string): number {
  return line.length - line.trimStart().length;
}

/**
 * Tokenize `lines` (already cut to one section) into blocks.
 * `base` is the 1-based file line of lines[0], kept for the report.
 */
export function tokenize(lines: string[], base = 1): Block[] {
  const out: Block[] = [];
  let i = 0;
  const n = lines.length;

  while (i < n) {
    const raw = lines[i];
    const line = raw.trimEnd();
    if (line.trim() === "") {
      i++;
      continue;
    }
    const at = base + i;

    // Table
    if (line.trimStart().startsWith("|")) {
      const rowsRaw: string[][] = [];
      while (i < n && lines[i].trimStart().startsWith("|")) {
        rowsRaw.push(splitRow(lines[i]));
        i++;
      }
      const body = rowsRaw.filter((r) => !isSep(r));
      const [columns = [], ...rows] = body;
      out.push({ type: "table", columns, rows, line: at });
      continue;
    }

    // Quote
    if (line.trimStart().startsWith(">")) {
      const parts: string[] = [];
      while (i < n && lines[i].trimStart().startsWith(">")) {
        parts.push(lines[i].trimStart().replace(/^>\s?/, ""));
        i++;
      }
      out.push({ type: "quote", text: clean(parts.join(" ")), line: at });
      continue;
    }

    // List (only at indent 0 here; nested lists are handled by recursion)
    const bm = BULLET.exec(line);
    const om = ORDERED.exec(line);
    if ((bm || om) && indentOf(line) === 0) {
      const ordered = !!om;
      const items: ListItem[] = [];
      while (i < n) {
        const l = lines[i].trimEnd();
        const b = BULLET.exec(l);
        const o = ORDERED.exec(l);
        const sameKind = ordered ? o : b;
        if (!sameKind || indentOf(l) !== 0) break;
        // first line of the item
        const firstText = ordered ? o![2] : b![1];
        i++;
        const own: string[] = [firstText];
        // continuation lines directly after (no blank) that are not new blocks
        while (i < n && lines[i].trim() !== "" && indentOf(lines[i]) > 0 && !isBlockStart(lines[i].trim())) {
          own.push(lines[i].trim());
          i++;
        }
        while (i < n && lines[i].trim() !== "" && indentOf(lines[i]) === 0 && !isBlockStart(lines[i])) {
          own.push(lines[i].trim());
          i++;
        }
        // nested: indented lines, possibly separated by blanks
        const nested: string[] = [];
        let nestedBase = base + i;
        let j = i;
        while (j < n) {
          if (lines[j].trim() === "") {
            nested.push("");
            j++;
            continue;
          }
          if (indentOf(lines[j]) >= 2) {
            if (nested.every((x) => x === "")) nestedBase = base + j - nested.length;
            nested.push(lines[j]);
            j++;
            continue;
          }
          break;
        }
        // trim trailing blanks so the item ends at the last indented line
        while (nested.length && nested[nested.length - 1] === "") nested.pop();
        const hasNested = nested.some((x) => x.trim() !== "");
        if (hasNested) {
          i = i + nested.length;
          const minIndent = Math.min(...nested.filter((x) => x.trim() !== "").map(indentOf));
          const dedented = nested.map((x) => (x.trim() === "" ? "" : x.slice(minIndent)));
          items.push({
            text: clean(own.join(" ")),
            children: tokenize(dedented, nestedBase),
            n: ordered ? Number(o![1]) : undefined,
          });
        } else {
          items.push({ text: clean(own.join(" ")), children: [], n: ordered ? Number(o![1]) : undefined });
        }
        // skip blanks between items of the same list
        let k = i;
        while (k < n && lines[k].trim() === "") k++;
        const next = k < n ? lines[k].trimEnd() : "";
        const continues = ordered ? ORDERED.test(next) : BULLET.test(next);
        if (continues && indentOf(next) === 0) i = k;
        else break;
      }
      out.push({ type: "list", ordered, items, line: at });
      continue;
    }

    // Paragraph
    const parts: string[] = [];
    while (i < n && lines[i].trim() !== "" && (parts.length === 0 || !isBlockStart(lines[i]))) {
      parts.push(lines[i].trim());
      i++;
    }
    out.push({ type: "para", text: clean(parts.join(" ")), line: at });
  }
  return out;
}

function isBlockStart(l: string): boolean {
  const t = l.trimEnd();
  return t.trimStart().startsWith("|") || t.trimStart().startsWith(">") || BULLET.test(t) || ORDERED.test(t);
}

/** Flatten a block back to text, for the report and for text-match flags. */
export function blockText(b: Block): string {
  switch (b.type) {
    case "para":
    case "quote":
      return b.text;
    case "table":
      return [b.columns.join(" | "), ...b.rows.map((r) => r.join(" | "))].join("\n");
    case "list":
      return b.items
        .map((it, idx) => {
          const head = (b.ordered ? `${it.n ?? idx + 1}. ` : "- ") + it.text;
          const kids = it.children.map(blockText).join("\n");
          return kids ? `${head}\n${kids.replace(/^/gm, "    ")}` : head;
        })
        .join("\n");
  }
}

/** Remove one pair of wrapping markers like ** or * from a string. */
export function stripWrap(s: string, mark: string): string {
  const t = s.trim();
  if (t.startsWith(mark) && t.endsWith(mark) && t.length > mark.length * 2) {
    return t.slice(mark.length, -mark.length).trim();
  }
  return t;
}
