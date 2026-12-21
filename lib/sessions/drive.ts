/**
 * A drive session as a spoken script. Only the pack's own words are read; the
 * few connecting lines ("Lesson.", "Say it after me.") are app chrome, not lesson
 * content. Long passages are cut at sentence ends, because some device voices
 * stop mid-utterance after ~15 seconds.
 */
import type { LessonPack } from "../content/schemas";
import { plain } from "../text";
import type { Session } from "./compose";

export interface Line {
  text: string;
  /** Silence after the line, ms — for a repeat, time to say it yourself. */
  pause: number;
  kind: "title" | "say" | "repeat";
  packId: string;
  /** Index of the section (unit) the line belongs to: skip ⏭ jumps sections. */
  section: number;
}

const MAX = 220;
const WPM = 150;

export function chunk(text: string): string[] {
  const s = plain(text);
  if (s.length <= MAX) return s ? [s] : [];
  const sentences = s.match(/[^.!?]+[.!?]+["”’)]*\s*|[^.!?]+$/g) ?? [s];
  const out: string[] = [];
  let buf = "";
  for (const x of sentences) {
    if ((buf + x).length > MAX && buf) {
      out.push(buf.trim());
      buf = "";
    }
    buf += x;
  }
  if (buf.trim()) out.push(buf.trim());
  return out;
}

const speakMs = (t: string) => Math.round((t.split(/\s+/).length / WPM) * 60_000);

export function buildScript(session: Session, packs: Record<string, LessonPack>): Line[] {
  const lines: Line[] = [];
  const said = new Set<string>();
  session.units.forEach((u, section) => {
    const p = packs[u.packId];
    const push = (text: string, kind: Line["kind"] = "say", pause = 450) =>
      chunk(text).forEach((t) => lines.push({ text: t, pause, kind, packId: p.id, section }));
    switch (u.kind) {
      case "hook":
        push(`${p.title}.`, "title", 900);
        if (p.hook.quote) push(p.hook.quote, "say", 900);
        break;
      case "card": {
        const c = p.cards[u.index];
        push(c.title, "title", 600);
        c.body.forEach((b) => push(b));
        c.bullets.forEach((b) => push(b, "say", 350));
        if (c.whatToDo) push(`What to do. ${c.whatToDo}`, "say", 900);
        break;
      }
      case "story":
        push(`A story. ${p.story.title}.`, "title", 700);
        p.story.body.forEach((b) => push(b));
        if (p.story.lesson) push(p.story.lesson, "say", 900);
        break;
      case "phrase": {
        if (!said.has(p.id)) {
          said.add(p.id);
          push("Phrases to use. Say each one after me.", "title", 600);
        }
        const t = plain(p.phrases[u.index].text);
        lines.push({ text: t, pause: Math.max(1800, Math.round(speakMs(t) * 1.3) + 1200), kind: "repeat", packId: p.id, section });
        break;
      }
      default:
        break; // quizzes, rewrites and role-plays need eyes or a microphone: not in the car
    }
  });
  return lines;
}

export function scriptSeconds(lines: Line[]): number {
  return Math.round(lines.reduce((s, l) => s + speakMs(l.text) + l.pause, 0) / 1000);
}
