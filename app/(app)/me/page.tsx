import { Page, Card } from "@/components/shell/Page";

export const metadata = { title: "Me" };

export default function MeScreen() {
  return (
    <Page eyebrow="Me" title="Me">
      <Card>
        <p className="text-ink-muted">Presence Profile, lens, progress, My Phrases, settings and data export arrive in Phases 3, 6 and 8.</p>
      </Card>
    </Page>
  );
}
