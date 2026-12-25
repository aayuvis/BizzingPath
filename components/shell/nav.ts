/** The destinations, in order (BUILD.md §6.1; the owner, 25 Dec 2026: Swipe lives inside the tabs, Speak is one of its own, Practice became Coach). */
export const NAV = [
  { href: "/today", label: "Today" },
  { href: "/path", label: "Path" },
  { href: "/watch", label: "Watch" },
  { href: "/accent", label: "Speak" },
  { href: "/coach", label: "Coach" },
  { href: "/me", label: "Me" },
] as { href: "/today" | "/path" | "/watch" | "/accent" | "/coach" | "/me"; label: string }[];
