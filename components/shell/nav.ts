/** The destinations, in order (BUILD.md §6.1, plus Watch and Swipe). `wide`: on a phone it is found under Practice. */
export const NAV = [
  { href: "/today", label: "Today" },
  { href: "/path", label: "Path" },
  { href: "/daily", label: "Swipe" },
  { href: "/watch", label: "Watch" },
  { href: "/practice", label: "Practice" },
  { href: "/tomorrow", label: "Tomorrow", wide: true },
  { href: "/me", label: "Me" },
] as { href: "/today" | "/path" | "/daily" | "/watch" | "/practice" | "/tomorrow" | "/me"; label: string; wide?: true }[];
