import { meta } from "@/lib/ld";
import { NotesView } from "@/components/founders/NotesView";
import { Page } from "@/components/shell/Page";

export const metadata = meta({ title: "Founders’ notes", path: "/notes/", description: "What tripped us up at work in America, in the founders’ own words. No names, no advice we didn’t need ourselves." });

export default function NotesScreen() {
  return (
    <Page title="Founders’ notes">
      <NotesView />
    </Page>
  );
}
