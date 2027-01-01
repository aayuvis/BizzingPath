import { Free, Section, WayIn } from "@/components/free/Shell";
import { TenWords } from "@/components/accent/TenWords";
import { FREE_WORDS } from "@/lib/accent/free";
import { ALL, BUSINESS, EVERYDAY_GROUPS } from "@/lib/accent/library";
import { crumbs, meta } from "@/lib/ld";

const TITLE = "Say these ten words the American way";
export const metadata = meta({ title: TITLE, path: "/speak/", description: "Ten words you need at work in America. Hear each one, watch the mouth, say it and compare. Free, with no login." });

/** Rounded down, so it is never a word too many. */
const MANY = (Math.floor(BUSINESS / 100) * 100).toLocaleString("en-US");
const TOPICS = [...new Set(ALL.map((w) => w.group))].filter((g) => !EVERYDAY_GROUPS.has(g)).map((g) => { const all = ALL.filter((w) => w.group === g); return { g, n: all.length, some: [0.3, 0.6, 0.9].map((at) => all[Math.floor(all.length * at)].word) }; });

export default function Speak() {
  return (
    <Free ld={[crumbs(["Home", "/"], ["Speak", "/speak/"])]} trail={[["Home", "/"], ["Speak"]]}>
      <h1 className="mb-4 text-[2.8rem] lg:text-[3.8rem]">{TITLE}</h1>
      <p className="max-w-[60ch] text-[1.1rem]">Hear the word, watch the mouth, say it, and compare. The first ten words are free, with no login. Keep your accent. This is only about being understood the first time.</p>
      <TenWords />
      <Section title="What to do with your mouth">
        <ol className="list-decimal pl-5 marker:font-bold marker:text-accent">{FREE_WORDS.map((w) => <li key={w.word} className="mb-3"><strong>{w.word}</strong>, {w.say.map((b, i) => (i === w.stress ? b.toUpperCase() : b.toLowerCase())).join("-")}. {w.fix} <span className="text-ink-muted">“{w.sentence}”</span></li>)}</ol>
      </Section>
      <Section title={`${MANY} business words and phrases`}>
        <p className="mb-4 max-w-[60ch]">The common ones you say every day, and the uncommon ones you only read. Look up a word before the meeting, hear it, and say it.</p>
        <ul aria-label="Topics" className="grid grid-cols-2 gap-3 lg:grid-cols-3">{TOPICS.map((t) => <li key={t.g} className="rounded-card bg-surface p-4"><strong className="block leading-snug">{t.g}</strong><span className="tnum text-[0.9rem] text-ink-muted">{t.n} to say</span><span className="mt-2 block text-[0.95rem]">{t.some.join(", ")}</span></li>)}</ul>
      </Section>
      <WayIn title={`Say all ${MANY}, five minutes a day`} text="The full course takes thirty days, one sound a day, and starts with the sounds that are new for you." />
    </Free>
  );
}
