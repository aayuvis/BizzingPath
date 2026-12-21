const STYLE: Record<string, string> = {
  legal_review: "bg-[#F6E3E3] text-[#7A1F1F] dark:bg-[#3A1E22] dark:text-[#F2B8B8]",
  kings_playbook_check: "bg-[#ECE6F5] text-[#43306E] dark:bg-[#2A2340] dark:text-[#CDBEF0]",
  sensitive_story: "bg-[#F7EBDA] text-[#6B3F0E] dark:bg-[#3A2A17] dark:text-[#F0CC9A]",
  cosmetic: "bg-surface-muted text-ink-muted",
  gap: "bg-[#E1EEF6] text-[#1F4B66] dark:bg-[#17293A] dark:text-[#A9D2EE]",
  warning: "bg-surface-muted text-ink-muted",
};

export function FlagChip({ kind, label }: { kind: string; label?: string }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[0.72rem] font-medium ${STYLE[kind] ?? STYLE.cosmetic}`}>
      {label ?? kind.replace(/_/g, " ")}
    </span>
  );
}
