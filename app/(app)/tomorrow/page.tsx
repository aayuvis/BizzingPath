import { Page } from "@/components/shell/Page";
import { Photo } from "@/components/shell/Hero";
import { ButtonLink } from "@/components/ui/Button";

export const metadata = { title: "Tomorrow" };

export default function TomorrowScreen() {
  return (
    <Page title="Tomorrow">
      <section className="relative isolate flex min-h-[420px] flex-col justify-end overflow-hidden rounded-card bg-surface p-5 lg:p-7">
        <Photo name="photo-tomorrow" />
        <p className="tag mb-2 text-accent">Coming soon</p>
        <h2 className="mb-3 text-[2.4rem] lg:text-[3.2rem]">Something big tomorrow?</h2>
        <p className="mb-5 max-w-[46ch] text-ink-muted">A game plan, the lines to say and a rehearsal, in 60 seconds. Until it opens, rehearse out loud tonight.</p>
        <ButtonLink href="/session/evening" className="w-full sm:w-auto sm:self-start">Rehearse tonight</ButtonLink>
      </section>
    </Page>
  );
}
