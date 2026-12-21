"use client";
import { useSyncExternalStore } from "react";
import { Check } from "lucide-react";
import { getHook, setHook, subscribeStore } from "@/lib/lesson/state";

/**
 * The hook's opening question (§6.4: "tap one of the hook buttons (logged)").
 * The answer is kept on this device, one per pack; tapping again changes it.
 */
export function HookChoice({ packId, prompt, options }: { packId: string; prompt: React.ReactNode; options: string[] }) {
  const chosen = useSyncExternalStore(subscribeStore, () => getHook(packId), () => null);
  return (
    <fieldset className="mt-8">
      <legend className="mb-3 font-medium">{prompt}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((b) => {
          const on = chosen === b;
          return (
            <button
              key={b}
              type="button"
              aria-pressed={on}
              onClick={() => setHook(packId, b)}
              className={`inline-flex min-h-12 items-center gap-2 rounded-control border px-5 font-medium transition-colors ${
                on ? "border-accent bg-lens-tint text-ink" : "border-line bg-surface hover:border-accent"
              }`}
            >
              {on && <Check size={16} aria-hidden className="text-accent" />}
              {b}
            </button>
          );
        })}
      </div>
      <p role="status" className="mt-3 min-h-6 text-[0.92rem] text-ink-muted">{chosen ? "Noted. Keep it in mind as you go." : ""}</p>
    </fieldset>
  );
}
