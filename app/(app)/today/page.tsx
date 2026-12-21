import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { Page, Card } from "@/components/shell/Page";
import { loadFramework } from "@/lib/content/load";
import { dayNumber, pickForDay } from "@/lib/today";

export const metadata = { title: "Today" };

/** Today's law rotates through the Level 0 rules by date until placement exists (Phase 3). */
export default function Today() {
  return (
    <Page eyebrow="Today" title="Good to see you.">
      <Suspense fallback={<Card className="mb-4 min-h-[132px]">{null}</Card>}>
        <TodaysLaw />
      </Suspense>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <h3 className="mb-1 text-[1.1rem] font-semibold">2-minute drill</h3>
          <p className="text-ink-muted">Arrives with the lesson player (Phase 2).</p>
        </Card>
        <Card>
          <h3 className="mb-1 text-[1.1rem] font-semibold">Continue</h3>
          <p className="text-ink-muted">Your next lesson appears here after onboarding (Phase 3).</p>
        </Card>
      </div>
      <p className="mt-8 text-[0.9rem] text-ink-muted">
        Building? <Link href="/admin/content" className="underline underline-offset-2">Content browser</Link>
      </p>
    </Page>
  );
}

async function TodaysLaw() {
  await io();
  const l0 = loadFramework().items.filter((i) => i.levelKey === "L0");
  const law = pickForDay(l0, dayNumber());
  return (
    <Card className="mb-4">
      <p className="mb-2 text-[0.8rem] font-medium uppercase tracking-[0.08em] text-ink-muted">
        Today’s {law.itemNoun.toLowerCase()} · {law.id}
      </p>
      <h2 className="mb-2 text-[1.5rem] font-semibold">{law.title}</h2>
      <p className="text-ink-muted">{law.frameworkName}</p>
    </Card>
  );
}
