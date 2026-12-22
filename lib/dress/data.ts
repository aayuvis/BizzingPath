/** Dress Sharp: eight occasions, how to adjust, and the mirror check (data/dress/dress.json; photographs: tools/art/dress.py). */
import raw from "@/data/dress/dress.json";
import { z } from "zod";

const Off = z.object({ say: z.string(), fix: z.string() });
export const Dress = z.object({
  occasions: z.array(z.object({ id: z.string(), name: z.string(), rule: z.string(), a: z.array(z.string()).length(3), b: z.array(z.string()).length(3), over: Off, under: Off, ask: z.string() })),
  adjust: z.array(z.object({ id: z.string(), name: z.string(), items: z.array(z.tuple([z.string(), z.string()])) })),
  mirror: z.array(z.string()),
  own: z.array(z.tuple([z.string(), z.string()])),
});
export type Occasion = z.infer<typeof Dress>["occasions"][number];
export const DRESS = raw as unknown as z.infer<typeof Dress>;
/** The dial, left to right. "a" is the look that works. */
export const DIAL = [["under", "Too little"], ["a", "Just right"], ["over", "Too much"]] as const;
export type Look = (typeof DIAL)[number][0];
