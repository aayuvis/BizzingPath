/**
 * A drive session as a spoken script. Only the pack's own words are read; the
 * one connecting line ("Say each one after me.") is app chrome, not lesson content.
 */
import type { LessonPack } from "../content/schemas";
import { plain } from "../text";
import { cardSaid, CHROME, doSaid, storySaid, titleSaid } from "../speech/clips";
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

const WPM = 150;

const speakMs = (t: string) => Math.round((t.split(/\s+/).length / WPM) * 60_000);

export function buildScript(session: Session, packs: Record<string, LessonPack>): Line[] {
  const lines: Line[] = [];
  const said = new Set<string>();
  session.units.forEach((u, section) => {
    const p = packs[u.packId];
    // One line is one recording (lib/speech/clips.ts).
    const push = (text: string | null, kind: Line["kind"] = "say", pause = 450) => {
      if (text) lines.push({ text: plain(text), pause, kind, packId: p.id, section });
    };
    switch (u.kind) {
      case "hook":
        push(titleSaid(p), "title", 900);
        if (p.hook.quote) push(p.hook.quote, "say", 900);
        break;
      case "card": {
        push(cardSaid(p, u.index), "say", 700);
        push(doSaid(p, u.index), "say", 900);
        break;
      }
      case "story":
        storySaid(p).forEach((t, i) => push(t, i ? "say" : "title", i ? 450 : 700));
        break;
      case "phrase": {
        if (!said.has(p.id)) {
          said.add(p.id);
          push(CHROME[0], "title", 600);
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
