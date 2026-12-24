import { Page } from "@/components/shell/Page";
import { Skills } from "@/components/check/Skills";
import { feedFilms } from "@/lib/films";

export const metadata = { title: "Your skills" };

export default function SkillsScreen() {
  return (
    <Page title="Your skills">
      <Skills videos={feedFilms().map(({ id, title, poster, dur }) => ({ id, title, poster, dur }))} />
    </Page>
  );
}
