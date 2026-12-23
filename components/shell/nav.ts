/** The destinations, in order (BUILD.md §6.1, plus Watch and Swipe). */
export const NAV = [
  { href: "/today", label: "Today" },
  { href: "/path", label: "Path" },
  { href: "/daily", label: "Swipe" },
  { href: "/watch", label: "Watch" },
  { href: "/practice", label: "Practice" },
  { href: "/me", label: "Me" },
] as { href: "/today" | "/path" | "/daily" | "/watch" | "/practice" | "/me"; label: string }[];
