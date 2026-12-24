/** Display labels — no file access, safe in client components. */
import type { LevelKey } from "./schemas";

export const LEVEL_LABEL: Record<LevelKey, string> = {
  L0: "Level 0 · Landing",
  L1: "Level 1 · Contributor",
  L2: "Level 2 · Career",
  L3: "Level 3 · Manager",
  L4: "Level 4 · Executive",
  AD: "American door",
};

export const LENS_LABEL = { IN: "India", CN: "China", DE: "Germany", JP: "Japan", KR: "South Korea", US: "United States" } as const;

/** The comparison screen. People who grew up here have no "back home": they have what they were told. */
export const COMPARE_LABEL = { "back-home": "Back home vs here", "their-norm": "Their norm vs yours", told: "What you’re told vs what works" } as const;
