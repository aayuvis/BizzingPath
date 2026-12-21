/**
 * BizzingPath brand tokens — BUILD.md §10. The single source for colour and
 * type; app/globals.css mirrors them as CSS variables (checked by
 * tests/unit/tokens.test.ts) so the family look can be aligned later from here.
 *
 * Feel: a private-bank app — deep ink, warm paper, one accent for actions.
 * No mascots, flags, chess pieces or crowns.
 */
export const color = {
  light: {
    bg: "#F7F4EE", // warm off-white paper
    surface: "#FFFDF9",
    surfaceMuted: "#EFEBE3",
    ink: "#0F1B2D", // deep navy ink
    inkMuted: "#4A5568",
    line: "#DDD6CA",
    accent: "#1F5F52", // the one action colour (deep green), AA on bg and surface
    accentInk: "#FFFFFF",
    lensTint: "#F1ECE1",
    danger: "#9B2C2C",
  },
  dark: {
    bg: "#0B1320",
    surface: "#121C2C",
    surfaceMuted: "#1A2638",
    ink: "#ECE7DE",
    inkMuted: "#A9B1BE",
    line: "#2A3647",
    accent: "#6FC2AC",
    accentInk: "#0B1320",
    lensTint: "#18243A",
    danger: "#F2A0A0",
  },
} as const;

/** Five pillar colours for Level 3–4 cards; text on them is white (AA). */
export const pillar = {
  Clarity: "#2F5E8C",
  Power: "#8A3A46",
  Network: "#2E6B4F",
  Execution: "#94571B",
  Strategy: "#584880",
} as const;

/** Muted accents for the Level 0–2 frameworks and the American door. */
export const levelAccent = {
  L0: "#6B7A8F",
  L1: "#6F7F6A",
  L2: "#806B5A",
  L3: "#2F5E8C",
  L4: "#584880",
  AD: "#5E6B78",
} as const;

export const type = {
  serif: "Source Serif 4", // headlines — authority
  sans: "Inter", // body — clean
  bodyMobilePx: 17, // §10: body ≥ 17px on mobile
  bodyDesktopPx: 17,
} as const;

export const layout = {
  contentMaxPx: 720, // §6.1: desktop content column
  railPx: 232,
  tabBarPx: 64,
} as const;
