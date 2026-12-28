"use client";
/** Every single lesson, by the skill it builds. */
import { useState } from "react";
import { subChip, subRow } from "@/components/shell/SubNav";
import { sessionOf } from "@/lib/library";
import { AXES, type AxisId } from "@/lib/onboarding/config";
import { Row, Save } from "./bits";
import { useLibrary } from "./useLibrary";

export function LessonsView() {
  const l = useLibrary(), [ax, setAx] = useState<AxisId>(AXES[0].id);
  if (!l) return <div className="min-h-[80dvh]" aria-busy="true" />;
  return (
    <>
      <div role="group" aria-label="Skill" className={subRow}>{AXES.map((a) => <button key={a.id} type="button" aria-pressed={a.id === ax} onClick={() => setAx(a.id)} className={subChip(a.id === ax)}>{a.label}</button>)}</div>
      <ul className="grid gap-2 lg:grid-cols-2">{AXES.find((a) => a.id === ax)!.items.flatMap((i) => sessionOf(i, l.lens) ?? []).map((s) => <li key={s.ref}><Row s={s} done={l.done(s.ref)}><Save s={s} /></Row></li>)}</ul>
    </>
  );
}
