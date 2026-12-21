/** Inline markdown → plain words (for speech and summaries). Shared by server and client. */
export function plain(s: string): string {
  return s
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\\([*_])/g, "$1")
    .replace(/\*\*|\*/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
