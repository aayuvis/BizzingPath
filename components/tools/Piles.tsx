"use client";
import { useState } from "react";
import { Check, Plus, Undo2, X } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { saveTool, useKey, type ToolNotes } from "@/lib/lesson/state";
import { hourLine, pileVerdict, type Tool } from "@/lib/tools";
import { BOX, CopyButton } from "./bits";

type P = NonNullable<ToolNotes["piles"]>;
const EMPTY: P = { items: [] };
const EDGE = ["border-ink-muted", "border-brass", "border-accent"];

/**
 * Last week in three piles, made by hand (the owner, 24 Dec 2026: "have the user make three piles").
 * Pick or type the pieces of the week, put them on a pile one at a time, then move one hour.
 * The same piles in the lesson and in the tool. On this device only.
 */
export function Piles({ tool, hourOnly = false }: { tool: Tool; hourOnly?: boolean }) {
  const d = tool.piles!;
  const kept = useKey<Record<string, ToolNotes>>("bp_tools", {});
  const st = kept?.[tool.id]?.piles ?? EMPTY;
  const save = (p: P) => saveTool(tool.id, (n) => ({ ...n, piles: p }));
  const [text, setText] = useState("");
  const { items } = st;
  const has = (t: string) => items.some((x) => x.t.toLowerCase() === t.toLowerCase());
  const left = items.filter((x) => x.p === undefined);
  const sorted = st.go && items.length > 0 && left.length === 0;

  const add = () => {
    const t = text.trim();
    if (t && !has(t)) save({ ...st, items: [...items, { t }] });
    setText("");
  };

  if (!st.go) {
    const own = items.filter((x) => !d.start.includes(x.t)).map((x) => x.t);
    return (
      <section aria-label="Your week" className="rounded-[22px] bg-surface p-5" onKeyDown={(e) => e.stopPropagation()}>
        <h2 className="text-[1.7rem]">{d.ask}</h2>
        <p className="mb-4 mt-1 text-[0.95rem] text-ink-muted">Tap what’s true. Add your own. It stays on this device.</p>
        <ul className="flex flex-wrap gap-2">
          {[...own, ...d.start].map((t) => {
            const on = has(t);
            return (
              <li key={t}>
                <button type="button" aria-pressed={on} onClick={() => save({ ...st, items: on ? items.filter((x) => x.t !== t) : [...items, { t }] })}
                  className={`flex min-h-11 items-center gap-1.5 rounded-full px-4 text-left text-[0.95rem] font-semibold ${on ? "bg-accent text-accent-ink" : "bg-surface-muted hover:bg-line"}`}>
                  {on && <Check size={15} aria-hidden />}{t}
                </button>
              </li>
            );
          })}
        </ul>
        <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); add(); }}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={d.eg} aria-label="Something else you did" maxLength={80} autoComplete="off" className={`${BOX} min-h-12 min-w-0 flex-1`} />
          <button type="submit" aria-label="Add" disabled={!text.trim()} className={buttonClass("secondary", "!px-4")}><Plus size={18} aria-hidden /></button>
        </form>
        <button type="button" disabled={items.length < 3} onClick={() => save({ ...st, go: true })} className={buttonClass("primary", "mt-4 w-full")}>
          {items.length < 3 ? `Pick ${3 - items.length} more` : `Sort these ${items.length}`}
        </button>
      </section>
    );
  }

  if (!sorted) {
    const now = left[0];
    const done = items.length - left.length;
    const put = (p: 0 | 1 | 2) => { navigator.vibrate?.(12); save({ ...st, last: now.t, items: items.map((x) => (x === now ? { ...x, p } : x)) }); };
    return (
      <section aria-label="Sort your week" className="rounded-[22px] bg-surface p-4" onKeyDown={(e) => e.stopPropagation()}>
        <div className="flex min-h-11 items-center justify-between">
          <p className="tag">{done + 1} of {items.length}</p>
          <button type="button" onClick={() => save(done ? { ...st, last: undefined, items: items.map((x) => (x.t === (st.last ?? items[done - 1].t) ? { t: x.t } : x)) } : { ...st, go: false })} className="flex min-h-11 items-center gap-1.5 px-2 text-[0.95rem] font-semibold text-ink-muted hover:text-ink"><Undo2 size={16} aria-hidden /> Back one</button>
        </div>
        <p key={now.t} role="status" className="pop mb-4 mt-2 text-center text-[1.7rem] font-semibold leading-tight">{now.t}</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {d.names.map((n, p) => (
            <button key={n.title} type="button" onClick={() => put(p as 0 | 1 | 2)} className={`flex min-h-[52px] items-center justify-between gap-3 rounded-[16px] border-l-4 bg-surface-muted px-4 py-2 text-left font-semibold hover:bg-line ${EDGE[p]}`}>
              {n.button}
              <span aria-hidden className="stat text-[1.4rem] text-ink-muted">{items.filter((x) => x.p === p).length || ""}</span>
            </button>
          ))}
        </div>
      </section>
    );
  }

  const pile = (p: number) => items.filter((x) => x.p === p).map((x) => x.t);
  const [off, , mine] = [pile(0), pile(1), pile(2)];
  const line = hourLine(st);
  const pick = (key: "from" | "to", list: string[], label: string) => (
    <fieldset>
      <legend className="mb-2 font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {list.map((t) => (
          <button key={t} type="button" aria-pressed={st[key] === t} onClick={() => save({ ...st, [key]: t })} className={`min-h-11 rounded-full px-4 text-left text-[0.95rem] font-semibold ${st[key] === t ? "bg-accent text-accent-ink" : "bg-surface-muted hover:bg-line"}`}>{t}</button>
        ))}
      </div>
    </fieldset>
  );
  return (
    <section aria-label="Your three piles" className="space-y-5" onKeyDown={(e) => e.stopPropagation()}>
      {!hourOnly && (
        <>
          <div className="grid gap-6 sm:grid-cols-3 sm:items-end sm:gap-3">
            {d.names.map((n, p) => (
              <div key={n.title} role="group" aria-label={n.title} className="flex flex-col-reverse gap-2 sm:flex-col">
                <ul className="flex flex-col-reverse gap-1.5">
                  {pile(p).map((t) => (
                    <li key={t} className={`pop rounded-[12px] border-l-4 bg-surface ${EDGE[p]}`}>
                      <button type="button" aria-label={`${t}: move to the next pile`} onClick={() => save({ ...st, from: st.from === t ? undefined : st.from, to: st.to === t ? undefined : st.to, items: items.map((x) => (x.t === t ? { t, p: ((p + 1) % 3) as 0 | 1 | 2 } : x)) })} className="min-h-11 w-full px-3 py-2 text-left text-[0.95rem] leading-snug hover:text-accent">{t}</button>
                    </li>
                  ))}
                </ul>
                <p className="flex items-baseline gap-2 border-line sm:border-t sm:pt-2"><span className={`stat text-[2rem] ${p === 2 ? "text-accent" : ""}`}>{pile(p).length}</span><span className="tag">{n.title}</span></p>
              </div>
            ))}
          </div>
          <p className="text-[1.15rem] font-semibold leading-snug" role="status">{d.verdicts[pileVerdict(items)]}</p>
          <p className="text-[0.95rem] text-ink-muted">Tap a piece to move it to the next pile.</p>
        </>
      )}
      {off.length > 0 && mine.length > 0 && (
        <div className="space-y-5 rounded-[22px] bg-surface p-5">
          <h2 className="text-[1.7rem]">Now move one hour</h2>
          {pick("from", off, "Take it from")}
          {pick("to", mine, "Give it to")}
          {line && (
            <div className="pop">
              <p role="status" className="rounded-[18px] bg-accent p-4 px-5 text-[1.15rem] font-semibold leading-snug text-accent-ink">{line}</p>
              <CopyButton text={line} label="Copy for my calendar" className={buttonClass("secondary", "mt-3 w-full")} />
            </div>
          )}
        </div>
      )}
      {!hourOnly && <button type="button" onClick={() => save(EMPTY)} className={buttonClass("ghost", "w-full")}><X size={16} aria-hidden /> Start again</button>}
    </section>
  );
}
