import { NotesView } from "@/components/founders/NotesView";
import { Page } from "@/components/shell/Page";

export const metadata = { title: "Founder’s notes" };

export default function NotesScreen() {
  return (
    <Page title="Founder’s notes">
      <NotesView />
    </Page>
  );
}
