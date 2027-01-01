import { Back } from "@/components/free/Home";
import { Faq, Free, Section, Tiles, WayIn } from "@/components/free/Shell";
import Image from "next/image";
import Link from "next/link";
import { FREE_WORDS } from "@/lib/accent/free";
import { asset } from "@/lib/base";
import { ButtonLink } from "@/components/ui/Button";
import { cents, guidePath, guides, lessonPath, lessons, videoPath, videos } from "@/lib/free";
import { app, faq, meta } from "@/lib/ld";
import { money, TRIAL_DAYS } from "@/lib/members/plans";
import { LAWS, WHAT } from "@/lib/what";

const ABOUT = "A language coach and a career coach for professionals who moved to the US. Speak clear American English, stand out at work and move up.";
export const metadata = { ...meta({ title: "Uprooters Club: excel at work in America", path: "/", description: ABOUT }), title: { absolute: "Uprooters Club: excel at work in America" } };

const FIRST = ["0.6", "0.3", "1.4", "1.8", "2.7", "2.5"];
const SHOW = ["up-subbarow", "toon-how-are-you", "up-schurz", "ill-try"];

export default function Home() {
  const c = cents(), all = lessons(), clips = videos();
  const QA = [
    { q: "What is Uprooters Club?", a: `Uprooters Club is an app for professionals who moved to the United States. It coaches two things: speaking clear American English, and getting ahead in an American workplace. It has ${all.length} lessons, 12 courses and the long course ${LAWS.title}, 32 hard talks to rehearse and more than 150 short videos.` },
    { q: "Who is it for?", a: "People with a career, who grew up somewhere else and now work in America or with Americans. The lessons change with the country you come from: India, China, Germany, Japan or South Korea. There is also a version for people who grew up in the US." },
    { q: "Who made it?", a: `${WHAT.by} The founders’ notes in the app are their own words. The pictures and voices are made with AI.` },
    { q: "Can’t I just ask ChatGPT or Claude?", a: "You can, and you should. They’re good when you already know what to ask. Uprooters Club is for the things nobody tells you to ask about: what your boss meant by “great start”, or why you weren’t in the room when the promotion was decided. Then it makes you practice, a few minutes a day." },
    { q: "Will it change my accent?", a: "It helps people understand you the first time. You practice the sounds that Americans mishear, five minutes a day. Keep your accent. It’s yours." },
    { q: "What does it cost?", a: `The first lesson, the first ten words, the videos and the first check are free, with no card. Membership is ${money(c.monthly)} a month or ${money(c.yearly)} a year, and starts with ${TRIAL_DAYS} free days. You can cancel any time, and there’s a full refund within 14 days of paying.` },
    { q: "Does it give immigration or legal advice?", a: "No. For questions about your visa, a contract or a dispute at work, talk to an attorney or your HR team." },
  ];
  return (
    <Free wide ld={[app(c), faq(QA)]}>
      <Back />
      <div className="grid items-center gap-x-10 gap-y-8 lg:grid-cols-[1.25fr_1fr]">
      <div>
      <h1 className="text-balance text-[3.1rem] lg:max-w-[16ch] lg:text-[5rem]">{WHAT.title}</h1>
      <p className="mt-5 max-w-[56ch] text-[1.2rem]">You were good at your job before you moved here. Then the rules changed, and nobody told you. Uprooters Club is your language coach and career coach for the American workplace.</p>
      <p className="mt-3 max-w-[56ch] text-ink-muted">{WHAT.by}</p>
      <div className="mt-7 flex flex-wrap gap-3"><ButtonLink href="/start/">Start free</ButtonLink><ButtonLink href="/videos/" variant="secondary">Watch a video</ButtonLink></div>
      </div>
      <span className="relative block aspect-[16/10] overflow-hidden rounded-card lg:aspect-[4/5]"><Image src={asset("/art/photo-l1.webp")} alt="" fill unoptimized priority className="object-cover object-[38%_20%]" /></span>
      </div>
      <div className="mt-12 grid gap-4 md:grid-cols-2">
        {[
          [WHAT.language.name, "Speak clear American English, five minutes a day. Thirty days of sounds, the sayings Americans use without noticing, and the words that land wrong in an email."],
          [WHAT.career.name, "Stand out and move up. 12 courses and more than 140 chapters: your first months here, being heard, getting promoted, leading an American team."],
          [LAWS.title, `${LAWS.line} ${LAWS.size}`],
        ].map(([h, p]) => <section key={h} className="rounded-card bg-surface p-6 md:last:col-span-2"><h2 className="mb-3 text-[1.9rem]">{h}</h2><p>{p}</p></section>)}
      </div>
      <Section title="Say it out loud">
        <p className="mb-5 max-w-[60ch]">Ten words you need at work. Hear each one, watch the mouth, say it and compare. They’re free, with no login.</p>
        <ul className="mb-6 flex flex-wrap gap-2">{FREE_WORDS.map((w) => <li key={w.word} className="rounded-full bg-surface px-4 py-2 font-semibold">{w.word}</li>)}</ul>
        <ButtonLink href="/speak/">Say ten words</ButtonLink>
      </Section>
      <Section title="How it works">
        <ol className="list-decimal pl-5 marker:font-bold marker:text-accent">
          <li className="mb-2">Tell us where you moved from, what you do and what’s bothering you at work. It takes about two minutes.</li>
          <li className="mb-2">Get a plan: the lessons that matter for you, in order. Each takes about ten minutes.</li>
          <li className="mb-2">Practice the hard talks out loud before the real one: a raise, a no, a promotion, an interview.</li>
        </ol>
      </Section>
      {guides().length > 0 && <Section title="Read a guide"><Tiles items={guides().slice(0, 4).map((g) => ({ href: guidePath(g.slug), title: g.q, line: g.description, img: g.img }))} /></Section>}
      <Section title="What people ask us first"><ul className="grid gap-x-8 gap-y-3 md:grid-cols-2">{FIRST.map((i) => all.find((l) => l.item === i)!).map((l) => <li key={l.item}><Link href={lessonPath(l.item)} className="font-semibold underline decoration-line decoration-2 underline-offset-4 hover:decoration-accent">{l.q}</Link></li>)}</ul><p className="mt-5"><Link href="/lessons/" className="font-bold text-accent underline-offset-4 hover:underline">All {all.length} questions</Link></p></Section>
      <Section title="Watch for a minute"><Tiles tall items={SHOW.map((i) => clips.find((v) => v.id === i)!).map((v) => ({ href: videoPath(v.id), title: v.title, line: v.line, img: v.img }))} /></Section>
      <Faq items={QA} />
      <WayIn title="You moved once. That was the hard part." text="Now learn the part nobody explained." />
    </Free>
  );
}
