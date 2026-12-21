import { Suspense } from "react";
import { Check } from "lucide-react";
import { Page, Card } from "@/components/shell/Page";
import { Eyebrow } from "@/components/ui/Button";
import { LENS_LABEL } from "@/lib/content/load";
import { LENSES } from "@/lib/content/schemas";
import { currentLens } from "@/lib/prefs";
import { setLens } from "./actions";

export const metadata = { title: "Me" };

export default function MeScreen() {
  return (
    <Page eyebrow="Me" title="Me">
      <Card className="mb-4">
        <Eyebrow className="mb-2">Your lens</Eyebrow>
        <p className="mb-4 text-ink-muted">
          The workplace you grew up in. Lessons compare it with how things are read in American offices — never which is right.
        </p>
        <Suspense fallback={<div className="h-[232px]" />}>
          <LensPicker />
        </Suspense>
      </Card>
      <Card className="mb-4">
        <Eyebrow className="mb-2">About the pictures</Eyebrow>
        <p className="text-ink-muted">
          The photographs in BizzingPath are made with an AI image model. The people in them are not real.
        </p>
      </Card>
      <Card>
        <p className="text-ink-muted">Presence Profile, progress, My Phrases, settings and data export arrive in Phases 3, 6 and 8.</p>
      </Card>
    </Page>
  );
}

async function LensPicker() {
  const lens = await currentLens();
  return (
    <form action={setLens} className="grid gap-2 sm:grid-cols-2">
      {LENSES.map((l) => (
        <button
          key={l}
          type="submit"
          name="lens"
          value={l}
          aria-pressed={l === lens}
          className={`flex min-h-12 items-center justify-between rounded-control border px-4 text-left font-medium transition-colors ${
            l === lens ? "border-accent bg-lens-tint text-ink" : "border-line bg-surface hover:border-accent"
          }`}
        >
          {LENS_LABEL[l]}
          {l === lens && <Check size={18} aria-hidden className="text-accent" />}
        </button>
      ))}
    </form>
  );
}
