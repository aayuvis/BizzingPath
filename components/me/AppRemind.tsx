"use client";
import { useState } from "react";
import { buttonClass } from "@/components/ui/Button";
import { setReminder, useReminder } from "@/lib/native";

const two = (n: number) => String(n).padStart(2, "0");

/** In the apps only: a reminder at a time they choose. Off until they ask for it. */
export function AppRemind() {
  const at = useReminder();
  const [time, setTime] = useState("08:00"), [said, setSaid] = useState(""), [busy, setBusy] = useState(false);
  const now = at ? `${two(at.hour)}:${two(at.minute)}` : null;
  const set = async (t: string | null) => {
    setBusy(true);
    const r = await setReminder(t);
    setSaid(r === "blocked" ? "Your phone is blocking it. Allow notifications for Uprooters Club in your phone’s settings, then try again." : "");
    setBusy(false);
  };
  const clock = at && new Date(2000, 0, 1, at.hour, at.minute).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return (
    <div>
      {clock ? (
        <div className="flex items-center justify-between gap-4">
          <p className="font-semibold">Every day at {clock}</p>
          <button type="button" disabled={busy} onClick={() => { setTime(now!); void set(null); }} className={buttonClass("secondary")}>Turn off</button>
        </div>
      ) : (
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void set(time); }}>
          <input type="time" aria-label="Remind me at" required value={time} onChange={(e) => setTime(e.target.value)} className="min-h-12 min-w-0 flex-1 rounded-control border border-line bg-surface px-4 text-[1.05rem]" />
          <button type="submit" disabled={busy || !time} className={buttonClass("secondary")}>Remind me</button>
        </form>
      )}
      <p role="status" className="mt-2 text-[0.9rem] text-ink-muted empty:hidden">{said}</p>
    </div>
  );
}
