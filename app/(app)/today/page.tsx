import { Page } from "@/components/shell/Page";
import { Hero } from "@/components/shell/Hero";
import { TodayBody, TodayHero, type Rule } from "@/components/today/TodayView";
import { loadFramework } from "@/lib/content/load";

export const metadata = { title: "Today" };

/**
 * Today is one decision: how much time do you have? The hero carries the single
 * primary action (continue the next lesson); every moment below is a session cut
 * to fit that time from the same place on the Path. The page is static; where you
 * are comes from this device (lib/store.ts).
 */
export default function Today() {
  const rules: Rule[] = loadFramework().items.map(({ id, title, itemNoun, frameworkName, levelKey }) => ({ id, title, itemNoun, frameworkName, levelKey }));
  return (
    <Page hero={<Hero photo="photo-today"><TodayHero /></Hero>}>
      <TodayBody rules={rules} />
    </Page>
  );
}
