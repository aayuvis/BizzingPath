/** A tiny made-up course for the tests. The real one is never in this repository in the clear. */
import sealed from "../../data/laws/sealed.json";
import type { Course } from "../../lib/laws";
import { seal } from "../../scripts/seal-laws";
import { lawsKey } from "../../server/members/laws";
import { FakeBox } from "./box";

export const SAMPLE: Course = {
  chapters: ["First", "Second", "Third", "Fourth", "Fifth", "Sixth"], minutes: 20, hours: 9,
  pages: [
    { id: "start", name: "Before you begin", line: "Start here", ch: 0, week: 0, parts: { step: [{ b: [["h", "Before you begin"], ["p", "Welcome to the sample."]] }] } },
    { id: "sample-law", name: "The sample law", line: "A line", ch: 1, week: 1, law: 1, alt: "A sample", parts: {
      why: [{ cover: 1, b: [] }, { b: [["h", "Why"], ["big", "Because it matters."]] }],
      what: [{ b: [["h", "A frame"], ["box", "A case", "It worked.", 1]] }],
      how: [{ b: [["way", [["Look", "1 min"]]], ["ul", ["One"]], ["prompts", [["Try it", "Ask me about [my case]."]], "The decision."]] }],
      practice: [{ b: [["q", "Which one?"], ["ask", "q1", [["The poor line", "No.", 0], ["The good line", "Clear.", 1]]]] }, { b: [["h", "Yours"], ["write", 0, "What happened?"]] }, { b: [["h", "Can you do it?"], ["level"]] }],
    }, extras: [{ h: "More", p: "", items: [{ t: "One more", b: [["p", "Extra."]] }] }] },
  ],
};
let made: Promise<FakeBox> | null = null;
export const lawsBox = (course: unknown = SAMPLE) => (made ??= (async () => {
  const box = new FakeBox(), pub = await (await lawsKey({ MEDIA: box })).json();
  await box.put(`private/laws-${sealed.id}`, await seal(JSON.stringify(course), pub));
  return box;
})());
