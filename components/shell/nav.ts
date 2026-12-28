/** The destinations, in order (BUILD.md §6.1; the owner, 25 Dec 2026: Swipe lives inside the tabs, Speak is one of its own, Practice became Coach; 28 Dec 2026: Watch became the Library). */
export const NAV = [
  { href: "/today", label: "Today" },
  { href: "/path", label: "Path" },
  { href: "/library", label: "Library" },
  { href: "/accent", label: "Speak" },
  { href: "/coach", label: "Coach" },
  { href: "/me", label: "Me" },
] as { href: "/today" | "/path" | "/library" | "/accent" | "/coach" | "/me"; label: string }[];
