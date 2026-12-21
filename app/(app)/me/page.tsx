import { Page, Card } from "@/components/shell/Page";
import { Eyebrow } from "@/components/ui/Button";
import { LensPicker } from "@/components/me/LensPicker";

export const metadata = { title: "Me" };

export default function MeScreen() {
  return (
    <Page eyebrow="Me" title="Me">
      <Card className="mb-4">
        <Eyebrow className="mb-2">Your lens</Eyebrow>
        <p className="mb-4 text-ink-muted">
          The workplace you grew up in. Lessons compare it with how things are read in American offices — never which is right.
        </p>
        <LensPicker />
      </Card>
      <Card className="mb-4">
        <Eyebrow className="mb-2">About the pictures</Eyebrow>
        <p className="text-ink-muted">
          The photographs in BizzingPath are made with an AI image model. The people in them are not real.
        </p>
      </Card>
      <Card>
        <p className="mb-2 text-ink-muted">Your lens and your place on the path are kept on this device only. Nothing is sent anywhere.</p>
        <p className="text-ink-muted">Presence Profile, progress, My Phrases, settings and data export arrive in Phases 3, 6 and 8.</p>
      </Card>
    </Page>
  );
}
