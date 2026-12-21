/**
 * BizzingPath brand tokens — theme "Meridian" (docs/design/THEME.md, which
 * overrides BUILD.md §10 on colour and type). app/globals.css mirrors these as
 * CSS variables; tests/unit/foundation.test.ts holds the two together and every
 * text pairing to WCAG AA.
 *
 * Midnight and chalk, a cobalt signal, a thin line of brass. Never cream,
 * never terracotta, never a soft serif.
 */
export const color = {
  light: {
    bg: "#F4F6FA", // chalk
    surface: "#FFFFFF",
    surfaceMuted: "#E9EDF4",
    ink: "#0A1630", // midnight ink
    inkMuted: "#4B5873",
    line: "#D5DCE7",
    accent: "#1F4FD1", // cobalt — the one action colour
    accentInk: "#FFFFFF",
    brass: "#A8803A", // a detail only: rules, the mark. Never text, never a button
    night: "#0A1630", // the hero band behind photography
    lensTint: "#EAF0FB",
    danger: "#B42335",
  },
  dark: {
    bg: "#060B16",
    surface: "#0D1526",
    surfaceMuted: "#152038",
    ink: "#E8EDF6",
    inkMuted: "#9AA7BF",
    line: "#22304A",
    accent: "#7EA2FF",
    accentInk: "#060B16",
    brass: "#C9A45E",
    night: "#0A1630",
    lensTint: "#111D35",
    danger: "#FF9AA6",
  },
} as const;

/** Five pillar colours for Level 3–4 cards; white text on each (AA). */
export const pillar = {
  Clarity: "#2453A6",
  Power: "#8C2F45",
  Network: "#1E6B5A",
  Execution: "#8A5A12",
  Strategy: "#4F3E8F",
} as const;

/** Quiet accents for the Level 0–2 frameworks and the American door. */
export const levelAccent = {
  L0: "#5C6F91",
  L1: "#3F6E8C",
  L2: "#5B5F8F",
  L3: "#2453A6",
  L4: "#4F3E8F",
  AD: "#4E6378",
} as const;

export const type = {
  display: "Sora", // headlines — geometric, set tight
  sans: "Inter", // body and UI
  bodyMobilePx: 17, // §10: body ≥ 17px on mobile
} as const;

export const shape = { radiusCard: 8, radiusControl: 6 } as const;

export const layout = {
  contentMaxPx: 720, // §6.1: desktop content column
  railPx: 240,
  tabBarPx: 64,
} as const;
