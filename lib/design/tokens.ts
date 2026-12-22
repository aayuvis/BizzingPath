/**
 * Uprooters Club brand tokens — theme "Performance" (owner's choice, Dec 2026; see
 * docs/design/THEME.md). A training app for your career: near-black, big numbers,
 * rings and bars, tight condensed headlines, ONE bold accent (volt) for action and
 * progress. Dark only, by design: the volt does not hold contrast on white.
 * app/globals.css mirrors these; tests/unit/foundation.test.ts holds them together
 * and every text pairing to WCAG AA.
 */
export const color = {
  bg: "#0A0B0D",
  surface: "#141619",
  surfaceMuted: "#1D2024",
  ink: "#F4F5F6",
  inkMuted: "#9CA3AD",
  line: "#2A2E35",
  accent: "#D4FF3F", // volt — action and progress only
  accentInk: "#0A0B0D",
  brass: "#C9A45E", // the mark's endpoint; never text
  night: "#000000",
  lensTint: "#1A2110", // a volt-tinted block: lens-specific and "you are here"
  danger: "#FF7A7A",
} as const;

/** Five pillar colours (Level 3–4), vivid on black; dark text on each (AA). */
export const pillar = {
  Clarity: "#5B9BFF",
  Power: "#FF6F8E",
  Network: "#34D6A0",
  Execution: "#FFB547",
  Strategy: "#B39CFF",
} as const;

/** One colour per level, used for rings and level blocks. */
export const levelAccent = {
  L0: "#D4FF3F",
  L1: "#5BE1FF",
  L2: "#FFB547",
  L3: "#5B9BFF",
  L4: "#B39CFF",
  AD: "#9CA3AD",
} as const;

export const type = {
  display: "Barlow Condensed", // headlines and numbers — condensed, bold, uppercase
  sans: "Inter Tight", // body and UI
  bodyMobilePx: 17, // §10: body ≥ 17px on mobile
} as const;

export const shape = { radiusCard: 14, radiusControl: 12 } as const;

export const layout = {
  contentMaxPx: 1040,
  railPx: 232,
  tabBarPx: 64,
} as const;
