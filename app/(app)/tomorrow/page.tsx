import { Page, Card } from "@/components/shell/Page";

export const metadata = { title: "Tomorrow" };

export default function TomorrowScreen() {
  return (
    <Page eyebrow="Tomorrow" title="Tomorrow">
      <Card>
        <p className="text-ink-muted">“I have something big tomorrow” — a plan and a rehearsal in 60 seconds — arrives in Phase 7.</p>
      </Card>
    </Page>
  );
}
