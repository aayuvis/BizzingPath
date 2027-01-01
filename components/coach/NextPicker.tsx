"use client";
/** What is next at work, and by when: two at the most. In the start, and in Coach when it changes. */
import { Check } from "lucide-react";
import { MAX_NEXT, WHEN, type Next } from "@/lib/coach/next";
import type { GoalId } from "@/lib/onboarding/config";

export function NextPicker({ options, value, onChange, today }: { options: { id: GoalId; label: string }[]; value: Next[]; onChange: (v: Next[]) => void; today: number }) {
  return (
    <ul className="grid gap-2">
      {options.map((o) => {
        const on = value.find((x) => x.id === o.id), full = !on && value.length >= MAX_NEXT;
        return (
          <li key={o.id} className={on ? "rounded-card bg-lens-tint ring-2 ring-accent" : ""}>
            <button type="button" aria-pressed={!!on} disabled={full} onClick={() => onChange(on ? value.filter((x) => x !== on) : [...value, { id: o.id, due: null }])}
              className={`flex min-h-14 w-full items-center justify-between gap-3 rounded-card px-4 py-3 text-left font-semibold leading-snug disabled:opacity-40 ${on ? "" : "bg-surface enabled:hover:bg-surface-muted"}`}>
              {o.label}{on && <Check size={18} aria-hidden className="shrink-0 text-accent" />}
            </button>
            {on && (
              <div role="group" aria-label={`${o.label}: by when?`} className="flex flex-wrap gap-2 px-4 pb-4">
                {WHEN.map(([name, days]) => {
                  const due = days === null ? null : today + days, is = on.due === due;
                  return <button key={name} type="button" aria-pressed={is} onClick={() => onChange(value.map((x) => (x === on ? { ...x, due } : x)))} className={`min-h-11 rounded-full px-4 text-[0.95rem] font-semibold ${is ? "bg-accent text-accent-ink" : "bg-surface-muted hover:bg-line"}`}>{name}</button>;
                })}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
