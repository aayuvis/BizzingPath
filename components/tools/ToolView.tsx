"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Check, Copy, Lock, X } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { saveTool, useKey, type ToolNotes } from "@/lib/lesson/state";
import { assemble, compOf, findWords, wordCount, type Tool } from "@/lib/tools";

const BOX = "w-full rounded-[14px] bg-surface-muted p-3.5 text-[1.02rem] leading-relaxed placeholder:text-ink-muted/70 focus:outline-2 focus:outline-accent";
const dollars = (n: number) => `${n < 0 ? "−" : ""}$${Math.abs(n).toLocaleString("en-US")}`;

function CopyButton({ text, label = "Copy", className = "" }: { text: string; label?: string; className?: string }) {
  const [said, setSaid] = useState("");
  return (
    <button type="button" className={className} onClick={() => navigator.clipboard.writeText(text).then(() => setSaid("Copied"), () => setSaid("Select it and copy"))}>
      <Copy size={16} aria-hidden /> <span role="status">{said || label}</span>
    </button>
  );
}

/** What was typed. The "hard days" tools live in this page only and are gone when it closes. */
function useNotes(t: Tool) {
  const kept = useKey<Record<string, ToolNotes>>("bp_tools", {});
  const [mine, setMine] = useState<ToolNotes>({});
  const notes = t.private ? mine : (kept?.[t.id] ?? {});
  return { notes, save: (f: (n: ToolNotes) => ToolNotes) => (t.private ? setMine(f) : saveTool(t.id, f)) };
}

export function ToolView({ tool: t, lessons }: { tool: Tool; lessons: { href: string; title: string }[] }) {
  const { notes, save } = useNotes(t);
  return (
    <div className="mx-auto max-w-[760px]">
      <Link href="/tools" className="tag mb-3 inline-block hover:text-ink">← Tools</Link>
      <h1 className="text-[2.8rem] !leading-[0.95] lg:text-[3.6rem]">{t.title}</h1>
      <p className="mb-7 mt-3 text-[1.1rem] text-ink-muted">{t.line}</p>
      {t.private && (
        <p className="mb-6 flex gap-3 rounded-card border-l-4 border-accent bg-surface p-4"><Lock size={18} aria-hidden className="mt-1 shrink-0 text-accent" /> Use your own phone, not the company’s. Nothing you type here is saved.</p>
      )}
      <div className="flex flex-col gap-9">
        {t.checks && <Words checks={t.checks} />}
        {t.steps && <Steps steps={t.steps} />}
        {t.calc && <Calc rows={t.calc} />}
        {t.fields && <Fields t={t} typed={notes.f ?? []} save={(f) => save((n) => ({ ...n, f }))} />}
        {t.log && <Log t={t} log={notes.log ?? []} save={(log) => save((n) => ({ ...n, log }))} />}
        {t.entries && <Entries t={t} />}
        {t.note && <p className="text-[0.95rem] text-ink-muted">{t.note}</p>}
        {lessons.length > 0 && (
          <section aria-label="Lessons">
            <p className="tag mb-3">The lesson behind it</p>
            <ul className="space-y-2">{lessons.map((l) => <li key={l.href}><Link href={l.href} className="block rounded-card bg-surface p-4 font-semibold hover:bg-surface-muted">{l.title}</Link></li>)}</ul>
          </section>
        )}
      </div>
    </div>
  );
}

function Entries({ t }: { t: Tool }) {
  const [q, setQ] = useState("");
  const flat = (x: string) => x.toLowerCase().replace(/’/g, "'");
  const list = t.entries!.filter((e) => flat(`${e.say} ${e.means}`).includes(flat(q.trim())));
  return (
    <section>
      {t.entries!.length > 8 && <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="What did they say?" aria-label="Search" className={`${BOX} mb-4 min-h-14 bg-surface`} />}
      <ul className="space-y-3">
        {list.map((e) => (
          <li key={e.say} className="overflow-hidden rounded-[22px] bg-surface">
            <p className="p-5 pb-3 text-[1.25rem] font-semibold leading-snug">{e.say}</p>
            <p className={`px-5 pb-4 ${t.copy ? "" : "text-ink-muted"}`}>{e.means}</p>
            <p className="border-t border-line bg-lens-tint px-5 py-3.5 font-semibold">{e.next}</p>
            {t.copy && <CopyButton text={e.means} className={buttonClass("ghost", "!px-5")} />}
          </li>
        ))}
      </ul>
      {!list.length && <p className="text-ink-muted" role="status">Not on the list yet. Ask the person: “What would you like me to do?”</p>}
    </section>
  );
}

function Steps({ steps }: { steps: NonNullable<Tool["steps"]> }) {
  const [on, setOn] = useState<number[]>([]);
  return (
    <ol className="space-y-2.5">
      {steps.map((s, i) => {
        const done = on.includes(i);
        return (
          <li key={i}>
            <button type="button" aria-pressed={done} onClick={() => setOn(done ? on.filter((x) => x !== i) : [...on, i])} className="flex w-full items-start gap-4 rounded-card bg-surface p-4 text-left hover:bg-surface-muted">
              <span aria-hidden className={`stat grid size-9 shrink-0 place-items-center rounded-full text-[1.1rem] ${done ? "bg-accent text-accent-ink" : "bg-surface-muted"}`}>{done ? <Check size={18} /> : i + 1}</span>
              <span className={`min-w-0 pt-1 ${done ? "text-ink-muted" : ""}`}>
                <span className="block leading-snug">{s.do}</span>
                {s.words && <span className="mt-2 block text-[1.12rem] font-semibold leading-snug text-accent">{s.words}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function Fields({ t, typed, save }: { t: Tool; typed: string[]; save: (f: string[]) => void }) {
  const any = typed.some((x) => x?.trim());
  return (
    <section className="space-y-5">
      {t.fields!.map((f, i) => (
        <label key={f.label} className="block">
          <span className="mb-2 block font-semibold">{f.label}</span>
          <textarea rows={2} value={typed[i] ?? ""} placeholder={f.eg} className={BOX} autoComplete="off"
            onChange={(e) => save(t.fields!.map((_, n) => (n === i ? e.target.value : (typed[n] ?? ""))))} />
        </label>
      ))}
      {any && (
        <div className="grid grid-cols-2 gap-2">
          <CopyButton text={assemble(t, typed)} className={buttonClass("primary")} />
          <button type="button" onClick={() => save([])} className={buttonClass("secondary")}>Clear</button>
        </div>
      )}
    </section>
  );
}

function Log({ t, log, save }: { t: Tool; log: NonNullable<ToolNotes["log"]>; save: (l: NonNullable<ToolNotes["log"]>) => void }) {
  const [text, setText] = useState("");
  const date = (at: number) => new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const add = () => {
    if (!text.trim()) return;
    save([{ at: Date.now(), t: text.trim() }, ...log]);
    setText("");
  };
  return (
    <section>
      <label className="block">
        <span className="mb-2 block font-semibold">{t.log!.ask}</span>
        <textarea rows={2} value={text} placeholder={t.log!.eg} onChange={(e) => setText(e.target.value)} className={BOX} autoComplete="off" />
      </label>
      <button type="button" onClick={add} disabled={!text.trim()} className={buttonClass("primary", "mt-3 w-full")}>Add</button>
      {log.length > 0 && (
        <>
          <ul className="mt-5 divide-y divide-line">
            {log.map((x) => (
              <li key={`${x.at}${x.t}`} className="flex items-start gap-3 py-3">
                <span className="min-w-0 flex-1"><span className="tag block">{date(x.at)}</span><span className="mt-1 block whitespace-pre-wrap">{x.t}</span></span>
                <button type="button" aria-label={`Remove: ${x.t}`} onClick={() => save(log.filter((y) => y !== x))} className="grid size-11 shrink-0 place-items-center text-ink-muted hover:text-ink"><X size={18} aria-hidden /></button>
              </li>
            ))}
          </ul>
          <CopyButton label={`Copy all ${log.length}`} text={[t.title, ...log.map((x) => `${date(x.at)}: ${x.t}`)].join("\n")} className={buttonClass("secondary", "mt-3 w-full")} />
        </>
      )}
    </section>
  );
}

const KIND = { smaller: "Makes you smaller", longer: "Makes it longer", colder: "Sounds colder here" } as const;
/** Paste an email: the words on the list light up, each with what to say instead. Rules, no AI; nothing kept. */
function Words({ checks }: { checks: NonNullable<Tool["checks"]> }) {
  const [text, setText] = useState("");
  const hits = findWords(text, checks);
  const marked: ReactNode[] = [];
  let at = 0;
  for (const h of hits) {
    marked.push(text.slice(at, h.at), <mark key={h.at} className="rounded bg-accent px-1 text-accent-ink">{text.slice(h.at, h.end)}</mark>);
    at = h.end;
  }
  marked.push(text.slice(at));
  const found = [...new Set(hits.map((h) => h.check))];
  return (
    <section>
      <textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste your email here. It stays on this page." aria-label="Your email" className={BOX} autoComplete="off" />
      {text.trim() && (
        <>
          <div className="my-5 grid grid-cols-2 gap-3" role="status">
            <p className="rounded-card bg-surface p-4"><span className="stat block text-[2.4rem] text-accent">{hits.length}</span><span className="tag">{hits.length === 1 ? "word to look at" : "words to look at"}</span></p>
            <p className="rounded-card bg-surface p-4"><span className="stat block text-[2.4rem]">{wordCount(text)}</span><span className="tag">Words in all</span></p>
          </div>
          {hits.length > 0 && <p className="mb-5 whitespace-pre-wrap rounded-card bg-surface p-5 leading-relaxed">{marked}</p>}
          <ul className="space-y-2">
            {found.map((c) => (
              <li key={c.find} className="rounded-card bg-surface p-4"><span className="tag block">{KIND[c.kind]}</span><span className="mt-1 block"><b>{c.find}</b> → {c.instead}</span></li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function Calc({ rows }: { rows: NonNullable<Tool["calc"]> }) {
  const [v, setV] = useState<Record<string, string>>(() => Object.fromEntries(rows.map((r) => [r.id, r.start === undefined ? "" : String(r.start)])));
  const out = compOf(Object.fromEntries(rows.map((r) => [r.id, Number(v[r.id].replace(/[^\d.]/g, "")) || 0])));
  return (
    <section className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-3">
        {rows.map((r) => (
          <label key={r.id} className="block"><span className="mb-1.5 block text-[0.95rem] font-semibold">{r.label}</span>
            <input inputMode="decimal" value={v[r.id]} onChange={(e) => setV({ ...v, [r.id]: e.target.value })} className={`${BOX} min-h-12`} autoComplete="off" />
          </label>
        ))}
      </div>
      <div className="self-start rounded-[22px] bg-surface p-5 lg:sticky lg:top-6" role="status">
        <p className="stat text-[3rem] text-accent">{dollars(out.year)}</p>
        <p className="tag">In a normal year</p>
        {out.first !== out.year && <p className="mt-3 font-semibold">{dollars(out.first)} in the first year</p>}
        <ul className="mt-4 divide-y divide-line">{out.parts.map((p) => <li key={p.label} className="flex justify-between gap-4 py-2 text-[0.95rem]"><span className="text-ink-muted">{p.label}</span><span className="tnum font-semibold">{dollars(p.value)}</span></li>)}</ul>
        <p className="mt-4 text-[0.88rem] text-ink-muted">Before tax. Stock can be worth less, or nothing. Ask a tax adviser before you count on it.</p>
      </div>
    </section>
  );
}
