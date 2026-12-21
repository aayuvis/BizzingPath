"use client";
import { Check } from "lucide-react";
import { LENSES } from "@/lib/content/schemas";
import { LENS_LABEL } from "@/lib/content/labels";
import { setLens, useLens } from "@/lib/store";

export function LensPicker() {
  const lens = useLens();
  return (
    <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="Your lens">
      {LENSES.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLens(l)}
          aria-pressed={l === lens}
          className={`flex min-h-12 items-center justify-between rounded-control border px-4 text-left font-medium transition-colors ${
            l === lens ? "border-accent bg-lens-tint text-ink" : "border-line bg-surface hover:border-accent"
          }`}
        >
          {LENS_LABEL[l]}
          {l === lens && <Check size={18} aria-hidden className="text-accent" />}
        </button>
      ))}
    </div>
  );
}
