import { Fragment, type ReactNode } from "react";

/**
 * Renders the content's inline markdown: **bold**, *italic*, [text](url) and
 * escaped characters (`\*`). Nothing else is markup, and nothing is injected
 * as HTML, so lesson text can never become script.
 */
export function Inline({ text }: { text: string }) {
  return <>{parse(text)}</>;
}

const TOKEN = /(\\[*_])|(\*\*([^*]+?)\*\*)|(\*([^*\s][^*]*?)\*)|(\[([^\]]+)\]\(([^)\s]+)\))/g;

function parse(s: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let k = 0;
  for (const m of s.matchAll(TOKEN)) {
    const at = m.index ?? 0;
    if (at > last) out.push(s.slice(last, at));
    if (m[1]) out.push(m[1].slice(1));
    else if (m[2]) out.push(<strong key={k++}>{parse(m[3])}</strong>);
    else if (m[4]) out.push(<em key={k++}>{parse(m[5])}</em>);
    else if (m[6]) {
      const href = m[8];
      const safe = /^(https?:|mailto:|\/)/.test(href);
      out.push(
        safe ? (
          <a key={k++} href={href} className="underline underline-offset-2" rel="noopener noreferrer">
            {parse(m[7])}
          </a>
        ) : (
          <Fragment key={k++}>{parse(m[7])}</Fragment>
        ),
      );
    }
    last = at + m[0].length;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}
