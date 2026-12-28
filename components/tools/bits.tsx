"use client";
import { useState } from "react";
import { Copy } from "lucide-react";

export const BOX = "w-full rounded-[14px] bg-surface-muted p-3.5 text-[1.02rem] leading-relaxed placeholder:text-ink-muted/70 focus:outline-2 focus:outline-accent";

export function CopyButton({ text, label = "Copy", className = "" }: { text: string; label?: string; className?: string }) {
  const [said, setSaid] = useState("");
  return (
    <button type="button" aria-label={label} className={className} onClick={() => navigator.clipboard.writeText(text).then(() => setSaid("Copied"), () => setSaid("Select it and copy"))}>
      <Copy size={16} aria-hidden /> <span role="status">{said || label}</span>
    </button>
  );
}
