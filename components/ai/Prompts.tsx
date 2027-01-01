"use client";
/** "Use AI for": prompts to copy, and the part to keep for yourself. The words are data (data/library/ai.json; the laws' own come with their course). */
import { ChevronDown } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { CopyButton } from "@/components/tools/bits";

export interface AiFor { keep: string; prompts: [title: string, prompt: string][] }
export function Prompts({ keep, prompts }: AiFor) {
  return (
    <div className="grid gap-2.5">
      <p className="text-ink-muted">Copy one into any AI chat that your company allows. Put your own facts where the [brackets] are, and check what comes back.</p>
      {prompts.map(([title, prompt]) => (
        <details key={title} name="ai-for" className="group/ask rounded-card bg-surface-muted px-4">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-3 font-semibold [&::-webkit-details-marker]:hidden">{title}<ChevronDown size={20} aria-hidden className="shrink-0 text-accent group-open/ask:rotate-180" /></summary>
          <p className="select-all pb-3">{prompt}</p>
          <CopyButton text={prompt} label="Copy the prompt" className={buttonClass("primary", "mb-4 !min-h-11")} />
        </details>
      ))}
      <div className="rounded-card p-4 ring-2 ring-accent"><p className="text-[0.95rem] font-semibold text-ink-muted">Keep this for yourself</p><p className="mt-0.5">{keep}</p></div>
    </div>
  );
}
