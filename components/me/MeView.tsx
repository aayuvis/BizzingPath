"use client";
import Link from "next/link";
import { useState } from "react";
import { Star, Volume2 } from "lucide-react";
import { Inline } from "@/components/content/Inline";
import { CheckCard } from "@/components/check/CheckCard";
import { PresencePanel } from "@/components/presence/PresenceMap";
import { Card } from "@/components/shell/Page";
import { NoteCard } from "@/components/founders/NotesView";
import { buttonClass, Stat } from "@/components/ui/Button";
import { eraseAll, togglePhrase, useKey, type SavedPhrase } from "@/lib/lesson/state";
import { useEvidence, useProfile } from "@/lib/profile";
import { NO_LOOP, wins, type Loop } from "@/lib/skills";
import { dayNumber } from "@/lib/today";
import { plain, speak } from "@/lib/speech/device";
import { usePath } from "@/lib/usePath";
import { LensPicker } from "./LensPicker";
import { MoveLink } from "./Move";

/** Lines they took from the cards and used at work. */
function Used() {
  const done = wins(useKey<Loop>("bp_loop", NO_LOOP) ?? NO_LOOP);
  if (!done.length) return null;
  return (
    <Card>
      <h2 className="mb-3 text-[1.7rem]">Used at work <span className="text-ink-muted">{done.length}</span></h2>
      <ul className="divide-y divide-line">{done.map((m) => <li key={m.day} className="py-2.5 font-medium">{m.text}</li>)}</ul>
    </Card>
  );
}

function Stats({ items }: { items: string[] }) {
  const ev = useEvidence(), act = useKey<Record<string, number>>("bp_activity", {}) ?? {}, day = dayNumber();
  return (
    <div className="grid grid-cols-3 gap-3">
      <Stat value={items.filter((i) => ev[i]?.learned).length} unit={`/${items.length}`} label="Lessons" />
      <Stat value={items.filter((i) => ev[i]?.applied).length} label="Applied" />
      <Stat value={Math.round(Array.from({ length: 7 }, (_, i) => act[day - i] ?? 0).reduce((a, b) => a + b, 0) / 60)} unit="min" label="7 days" />
    </div>
  );
}

export function MeView() {
  const s = usePath();
  const profile = useProfile();
  const phrases = useKey<SavedPhrase[]>("bp_phrases", []) ?? [];
  const [sure, setSure] = useState(false);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
      <div className="flex min-w-0 flex-col gap-4">
        <PresencePanel items={s.ready ? s.path.map((p) => p.itemId) : []} />
        <Stats items={s.ready ? s.path.map((p) => p.itemId) : []} />
        <CheckCard />
        {profile && <Link href="/start" className={buttonClass("secondary", "w-full")}>Redo my start</Link>}
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <Card>
          <h2 className="mb-4 text-[1.7rem]">My phrases <span className="text-ink-muted">{phrases.length}</span></h2>
          {phrases.length === 0 ? <p className="text-ink-muted">Tap the star beside a phrase in any lesson to keep it here.</p> : (
            <ul className="divide-y divide-line">
              {phrases.map((p) => (
                <li key={p.packId + p.text} className="flex items-center gap-1 py-2">
                  <p className="min-w-0 flex-1 font-medium"><Inline text={p.text} /></p>
                  <button type="button" onClick={() => speak(plain(p.text))} aria-label={`Hear: ${plain(p.text)}`} className="grid size-11 shrink-0 place-items-center text-ink-muted hover:text-ink"><Volume2 size={19} aria-hidden /></button>
                  <button type="button" onClick={() => togglePhrase(p)} aria-label={`Remove: ${plain(p.text)}`} className="grid size-11 shrink-0 place-items-center text-accent"><Star size={19} fill="currentColor" aria-hidden /></button>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Used />
        <Card>
          <h2 className="mb-1 text-[1.7rem]">Your lens</h2>
          <p className="mb-4 text-[0.92rem] text-ink-muted">Where you learned how work works.</p>
          <LensPicker />
        </Card>
        <Card>
          <h2 className="mb-1 text-[1.7rem]">Another device</h2>
          <p className="mb-4 text-[0.92rem] text-ink-muted">A private link that opens your place there. Anyone with the link can see your progress.</p>
          <MoveLink />
        </Card>
        <NoteCard />
        <Card>
          <h2 className="mb-1 text-[1.7rem]">Your data</h2>
          <p className="mb-4 text-[0.92rem] text-ink-muted">Kept on this device only. Nothing is sent anywhere.</p>
          {sure ? (
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => { eraseAll(); location.reload(); }} className={buttonClass("secondary", "!text-danger")}>Erase it all</button>
              <button type="button" onClick={() => setSure(false)} className={buttonClass("secondary")}>Keep it</button>
            </div>
          ) : <button type="button" onClick={() => setSure(true)} className={buttonClass("secondary")}>Erase my data</button>}
          <p className="mt-5 text-[0.85rem] text-ink-muted">Photographs in Uprooters Club are made with an AI image model. The people in them are not real.</p>
        </Card>
      </div>
    </div>
  );
}
