import { HIDDEN } from "@/lib/ld";
import Link from "next/link";
import { Page } from "@/components/shell/Page";
import { GROUPS, SHOWN } from "@/lib/tools";

export const metadata = { title: "Tools", robots: HIDDEN };

export default function ToolsScreen() {
  return (
    <Page title="Tools">
      <div className="flex flex-col gap-9">
        {GROUPS.filter((g) => SHOWN.some((t) => t.group === g)).map((g) => (
          <section key={g} aria-label={g}>
            <h2 className="mb-3 text-[1.7rem]">{g}</h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {SHOWN.filter((t) => t.group === g).map((t) => (
                <li key={t.id}>
                  <Link href={`/tools/${t.id}`} className="block h-full rounded-card bg-surface p-5 hover:bg-surface-muted">
                    <span className="block text-[1.12rem] font-semibold">{t.title}</span>
                    <span className="mt-1 block text-[0.92rem] text-ink-muted">{t.line}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Page>
  );
}
