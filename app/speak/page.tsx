import { Free, Section, WayIn } from "@/components/free/Shell";
import { TenWords } from "@/components/accent/TenWords";
import { FREE_WORDS } from "@/lib/accent/free";
import { BANK } from "@/lib/accent/data";
import { crumbs, meta } from "@/lib/ld";

const TITLE = "Say these ten words the American way";
export const metadata = meta({ title: TITLE, path: "/speak/", description: "Ten words you need at work in America. Hear each one, watch the mouth, say it and compare. Free, with no login." });

export default function Speak() {
  return (
    <Free ld={[crumbs(["Home", "/"], ["Speak", "/speak/"])]} trail={[["Home", "/"], ["Speak"]]}>
      <h1 className="mb-4 text-[2.8rem] lg:text-[3.8rem]">{TITLE}</h1>
      <p className="max-w-[60ch] text-[1.1rem]">Hear the word, watch the mouth, say it, and compare. The first ten words are free, with no login. Keep your accent. This is only about being understood the first time.</p>
      <TenWords />
      <Section title="What to do with your mouth">
        <ol className="list-decimal pl-5 marker:font-bold marker:text-accent">{FREE_WORDS.map((w) => <li key={w.word} className="mb-3"><strong>{w.word}</strong>, {w.say.map((b, i) => (i === w.stress ? b.toUpperCase() : b.toLowerCase())).join("-")}. {w.fix} <span className="text-ink-muted">“{w.sentence}”</span></li>)}</ol>
      </Section>
      <WayIn title={`${BANK.words.length - FREE_WORDS.length} more words, five minutes a day`} text="The full course takes thirty days, one sound a day, and starts with the sounds that are new for you." />
    </Free>
  );
}
