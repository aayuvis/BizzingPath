import { Page, Card } from "@/components/shell/Page";

export const metadata = { title: "Practice" };

export default function PracticeScreen() {
  return (
    <Page eyebrow="Practice" title="Practice">
      <Card>
        <p className="text-ink-muted">Role-plays, the Rewrite tool, the Word Lab and the tools library arrive in Phases 4 and 7.</p>
      </Card>
    </Page>
  );
}
