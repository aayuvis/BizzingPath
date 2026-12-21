/**
 * Every line the app reads aloud, and the id of its recording. The screens and the
 * recorder (tools/voice) both ask here, so a clip can never say something the screen
 * doesn't. Change a lesson's text and its id changes: the old clip is simply unused.
 */
import type { LessonPack } from "../content/schemas";
import { beatsOf, comebackOf } from "../daily";
import { plain } from "../text";

export const NARRATOR = "narrator";
/** One voice per colleague's portrait. */
export type Voice = typeof NARRATOR | `face-${"f" | "m"}${1 | 2 | 3 | 4}`;

/** cyrb53: small, stable, the same in the browser and in Node. */
export function clipId(text: string, voice: string = NARRATOR): string {
  const s = `${voice}|${text}`;
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

const stop = (s: string) => (/[.!?…][”"’)]*$/.test(s) ? s : `${s}.`);
export const cardSaid = (p: LessonPack, i: number) => plain([p.cards[i].title, ...p.cards[i].body, ...p.cards[i].bullets].map(stop).join(" "));
export const doSaid = (p: LessonPack, i: number) => (p.cards[i].whatToDo ? plain(`What to do: ${p.cards[i].whatToDo}`) : null);
export const titleSaid = (p: LessonPack) => plain(stop(p.title));
export const storySaid = (p: LessonPack) => [stop(p.story.title), ...beatsOf(p.story.body), ...(p.story.lesson ? [lessonLine(p)] : [])].map(plain);
export const lessonLine = (p: LessonPack) => (p.story.lesson ?? "").replace(/^./, (c) => c.toUpperCase());

export function clipsOf(p: LessonPack): { text: string; voice: Voice }[] {
  const n = (text: string | null) => (text ? [{ text, voice: NARRATOR as Voice }] : []);
  const c = comebackOf(p);
  return [
    ...n(titleSaid(p)),
    ...n(p.hook.quote && plain(p.hook.quote)),
    ...p.cards.flatMap((_, i) => [...n(cardSaid(p, i)), ...n(doSaid(p, i))]),
    ...storySaid(p).flatMap(n),
    ...p.phrases.flatMap((x) => n(plain(x.text))),
    ...(c ? [{ text: plain(c.says), voice: c.face as Voice }] : []),
  ];
}
/** App chrome that drive mode says between lessons. */
export const CHROME = ["Phrases to use. Say each one after me."];
