"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, SkipBack, SkipForward, X } from "lucide-react";
import type { Line } from "@/lib/sessions/drive";
import { scriptSeconds } from "@/lib/sessions/drive";
import { canSpeak, preload, speak, stopSpeaking } from "@/lib/speech/device";
import { markHeard } from "@/lib/lesson/state";
import { useActiveTime } from "@/lib/lesson/useActive";

const RATES = [1, 1.15, 1.3] as const;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Drive mode (MOMENTS.md): eyes-free. One huge play/pause, skip by section,
 * three speeds, the screen kept awake, the place kept on this device. Nothing
 * on screen needs reading; the current lesson's title is there for a glance
 * when parked. Headset and car buttons work where the browser exposes them.
 */
export function DrivePlayer({ lines, titles }: { lines: Line[]; titles: Record<string, string> }) {
  const router = useRouter();
  const key = `bp_drive_${lines[0]?.packId ?? ""}`;
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState<(typeof RATES)[number]>(1);
  const [voiceOk, setVoiceOk] = useState(true);
  const run = useRef(0);
  const done = idx >= lines.length;
  useActiveTime(playing, true);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of device capability and saved place
    setVoiceOk(canSpeak());
    const saved = Number(localStorage.getItem(key));
    if (Number.isInteger(saved) && saved > 0 && saved < lines.length) setIdx(saved);
  }, [key, lines.length]);

  useEffect(() => {
    if (!done) localStorage.setItem(key, String(idx));
  }, [key, idx, done]);

  // The player loop: speak the line, hold its pause, move on. A new run cancels the old.
  useEffect(() => {
    if (!playing || done) return;
    const me = ++run.current;
    (async () => {
      const line = lines[idx];
      void preload(lines.slice(idx + 1, idx + 6).map((l) => l.text));
      await speak(line.text, rate);
      if (run.current !== me) return;
      await sleep(line.pause / rate);
      if (run.current !== me) return;
      setIdx((i) => i + 1);
    })();
    const r = run;
    return () => {
      r.current++; // cancels this run's pending steps
      stopSpeaking();
    };
  }, [playing, idx, rate, lines, done]);

  useEffect(() => {
    if (!done) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the drive ended
    setPlaying(false);
    localStorage.removeItem(key);
    markHeard(lines.map((l) => l.packId));
  }, [done, key, lines]);

  // Keep the screen on while playing (where supported).
  useEffect(() => {
    if (!playing) return;
    let lock: WakeLockSentinel | null = null;
    navigator.wakeLock?.request("screen").then((l) => (lock = l)).catch(() => {});
    return () => void lock?.release().catch(() => {});
  }, [playing]);

  const section = lines[Math.min(idx, lines.length - 1)]?.section ?? 0;
  const jump = useCallback(
    (dir: 1 | -1) => {
      stopSpeaking();
      if (dir === 1) {
        const n = lines.findIndex((l, i) => i > idx && l.section !== section);
        setIdx(n === -1 ? lines.length : n);
      } else {
        // Back: to the start of this section, or the previous one if already there.
        const startHere = lines.findIndex((l) => l.section === section);
        const target = idx > startHere ? section : section - 1;
        setIdx(Math.max(0, lines.findIndex((l) => l.section >= target)));
      }
    },
    [idx, lines, section],
  );
  const toggle = useCallback(() => setPlaying((p) => !p), []);

  // Headset / car controls.
  useEffect(() => {
    const ms = navigator.mediaSession;
    if (!ms) return;
    const set = (a: MediaSessionAction, h: MediaSessionActionHandler | null) => {
      try {
        ms.setActionHandler(a, h);
      } catch {}
    };
    set("play", () => setPlaying(true));
    set("pause", () => setPlaying(false));
    set("nexttrack", () => jump(1));
    set("previoustrack", () => jump(-1));
    ms.metadata = new MediaMetadata({ title: titles[lines[idx]?.packId] ?? "Drive", artist: "Uprooters Club" });
    return () => ["play", "pause", "nexttrack", "previoustrack"].forEach((a) => set(a as MediaSessionAction, null));
  }, [jump, titles, lines, idx]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "k") {
        e.preventDefault();
        toggle();
      } else if (e.key === "ArrowRight") jump(1);
      else if (e.key === "ArrowLeft") jump(-1);
      else if (e.key === "Escape") router.push("/today");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle, jump, router]);

  const total = scriptSeconds(lines);
  const left = scriptSeconds(lines.slice(idx));
  const line = lines[idx];
  const packOrder = [...new Set(lines.map((l) => l.packId))];

  return (
    <div className="dark flex min-h-dvh flex-col bg-bg text-ink">
      <header className="flex items-center justify-between px-5 pt-[max(env(safe-area-inset-top),16px)]">
        <Link href="/today" aria-label="Leave drive mode — your place is kept" className="-ml-2 rounded-control p-3 text-ink-muted hover:text-white">
          <X size={26} aria-hidden />
        </Link>
        <p className="tag text-accent">Drive</p>
        <button
          type="button"
          onClick={() => setRate((r) => RATES[(RATES.indexOf(r) + 1) % RATES.length])}
          className="min-h-12 min-w-16 rounded-control border border-line px-3 text-[1rem] font-semibold tnum"
          aria-label={`Speed ${rate} times — tap to change`}
        >
          {rate}×
        </button>
      </header>

      <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col justify-center px-6">
        {done ? (
          <div className="text-center">
            <h1 className="mb-3 text-[3.4rem]">Drive done.</h1>
            <p className="mb-8 text-ink-muted">
              {packOrder.length} lesson{packOrder.length > 1 ? "s" : ""} heard. Their questions are waiting on your path.
            </p>
            <Link href="/today" className="inline-flex min-h-14 items-center rounded-control bg-accent px-8 text-[1.1rem] font-semibold text-accent-ink">
              Back to Today
            </Link>
          </div>
        ) : (
          <>
            <p className="mb-2 text-center text-[0.85rem] text-ink-muted tnum">
              Lesson {packOrder.indexOf(line.packId) + 1} of {packOrder.length} · {Math.max(1, Math.round(left / 60))} min left
            </p>
            <h1 className="mb-10 text-center text-[2.6rem] lg:text-[3.6rem]">{titles[line.packId]}</h1>
            {line.kind === "repeat" && playing && (
              <p className="mb-8 text-center text-[1.05rem] font-semibold text-accent" aria-live="polite">Your turn — say it out loud</p>
            )}
            {!voiceOk && (
              <p className="mb-8 rounded-card border border-line p-4 text-center text-ink-muted">
                This browser has no voice to read aloud. Try Safari on iPhone or Chrome.
              </p>
            )}
            <div className="flex items-center justify-center gap-6">
              <button type="button" onClick={() => jump(-1)} aria-label="Back to the start of this part" className="grid size-20 place-items-center rounded-full border border-line active:bg-surface-muted">
                <SkipBack size={30} aria-hidden />
              </button>
              <button
                type="button"
                onClick={toggle}
                disabled={!voiceOk}
                aria-label={playing ? "Pause" : "Play"}
                className="grid size-32 place-items-center rounded-full bg-accent text-accent-ink shadow-[0_0_0_8px_rgba(212,255,63,0.15)] disabled:opacity-40"
              >
                {playing ? <Pause size={52} aria-hidden /> : <Play size={52} className="translate-x-1" aria-hidden />}
              </button>
              <button type="button" onClick={() => jump(1)} aria-label="Skip to the next part" className="grid size-20 place-items-center rounded-full border border-line active:bg-surface-muted">
                <SkipForward size={30} aria-hidden />
              </button>
            </div>
            <div className="mt-12 h-1 overflow-hidden rounded-full bg-surface-muted" role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={total - left}>
              <div className="h-full bg-accent transition-[width] duration-300" style={{ width: `${((total - left) / Math.max(1, total)) * 100}%` }} />
            </div>
          </>
        )}
      </main>
      <p className="px-6 pb-[max(env(safe-area-inset-bottom),16px)] text-center text-[0.8rem] text-ink-muted">
        Set it going before you pull away. Eyes on the road.
      </p>
    </div>
  );
}
