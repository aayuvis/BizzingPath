import { NotesView } from "@/components/founders/NotesView";
import { Page } from "@/components/shell/Page";

export const metadata = { title: "Founders’ notes" };

export default function NotesScreen() {
  return (
    <Page title="Founders’ notes">
      <NotesView />
    </Page>
  );
}
