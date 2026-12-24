import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { COMPARE_LABEL } from "@/lib/content/labels";
import { loadPack, loadFramework, loadIndex, LENS_LABEL, LEVEL_LABEL } from "@/lib/content/load";
import { Inline } from "@/components/content/Inline";
import { FlagChip } from "@/components/admin/FlagChip";
import type { Table } from "@/lib/content/schemas";

export const metadata = { title: "Pack" };

function Section({ title, children, count }: { title: string; children: ReactNode; count?: number }) {
  return (
    <section className="rounded-card border border-line bg-surface p-4 sm:p-5">
      <h2 className="mb-3 text-[1.15rem] font-semibold">
        {title}
        {count !== undefined && <span className="ml-2 text-[0.85rem] font-normal text-ink-muted">{count}</span>}
      </h2>
      {children}
    </section>
  );
}

function TableView({ t }: { t: Table }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] border-collapse text-[0.9rem]">
        <thead>
          <tr>
            {t.columns.map((c, i) => (
              <th key={i} className="border-b border-line px-2 py-1.5 text-left font-semibold">
                <Inline text={c} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {t.rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} className="border-b border-line px-2 py-1.5 align-top">
                  <Inline text={c} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const Muted = ({ children }: { children: ReactNode }) => <span className="text-ink-muted">{children}</span>;

export function generateStaticParams() {
  return loadIndex().map((p) => ({ packId: p.id }));
}

export default function PackPage({ params }: { params: Promise<{ packId: string }> }) {
  return <PackView params={params} />;
}

async function PackView({ params }: { params: Promise<{ packId: string }> }) {
  const { packId } = await params;
  const p = loadPack(packId);
  if (!p) notFound();
  const item = loadFramework().items.find((i) => i.id === p.itemId);
  const index = loadIndex();
  const pos = index.findIndex((x) => x.id === p.id);
  const prev = index[pos - 1];
  const next = index[pos + 1];

  return (
    <main className="mx-auto max-w-[900px] px-5 py-6">
      <nav className="mb-4 flex justify-between text-[0.85rem] text-ink-muted">
        {prev ? <Link href={`/admin/content/${prev.id}`}>← {prev.id}</Link> : <span />}
        {next ? <Link href={`/admin/content/${next.id}`}>{next.id} →</Link> : <span />}
      </nav>
      <p className="text-[0.8rem] font-medium uppercase tracking-[0.08em] text-ink-muted">
        {p.id} · {LENS_LABEL[p.lens]} · {LEVEL_LABEL[p.level]}
      </p>
      <h1 className="mb-1 text-[1.9rem] font-semibold">{p.title}</h1>
      {item && (
        <p className="mb-3 text-ink-muted">
          {item.itemNoun} {item.id}: {item.title} — {item.frameworkName}
          {item.pillar ? ` · ${item.pillar}` : ""}
        </p>
      )}
      <p className="mb-4 text-[0.82rem] text-ink-muted">
        Source: <code>{p.source.file}:{p.source.headingLine}</code> “{p.source.heading}”
        {p.source.v1Number && ` · v1 pack ${p.source.v1Number} → v2 ${p.itemId}`}
      </p>

      {(p.flags.length > 0 || p.gaps.length > 0 || p.privateScreens) && (
        <div className="mb-5 flex flex-col gap-1.5 rounded-card border border-line bg-lens-tint p-4 text-[0.9rem]">
          {p.flags.map((f, i) => (
            <p key={i}>
              <FlagChip kind={f.kind} /> {f.reason}
              {f.where && <Muted> — {f.where}</Muted>}
            </p>
          ))}
          {p.gaps.map((g, i) => (
            <p key={`g${i}`}>
              <FlagChip kind="gap" label="content gap" /> {g}
            </p>
          ))}
          {p.privateScreens && (
            <p>
              <FlagChip kind="cosmetic" label="private screens" /> “Things nobody tells you, said privately.” Sharing off.
            </p>
          )}
        </div>
      )}

      <div className="flex flex-col gap-4">
        <Section title="Meta">
          <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-[0.92rem]">
            {Object.entries(p.meta)
              .filter(([k, v]) => k !== "extra" && v)
              .map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-ink-muted">{k}</dt>
                  <dd>
                    <Inline text={String(v)} />
                  </dd>
                </div>
              ))}
            {Object.entries(p.meta.extra).map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-ink-muted">extra · {k}</dt>
                <dd>
                  <Inline text={v} />
                </dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section title="Hook">
          {p.hook.quote && (
            <blockquote className="mb-3 border-l-4 border-accent pl-4 font-display text-[1.15rem]">
              <Inline text={p.hook.quote} />
            </blockquote>
          )}
          {p.hook.prompt ? (
            <>
              <p className="mb-2 italic">
                <Inline text={p.hook.prompt} />
              </p>
              <div className="flex flex-wrap gap-2">
                {p.hook.buttons.map((b) => (
                  <span key={b} className="rounded-full border border-line px-3 py-1 text-[0.9rem]">
                    {b}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <Muted>No prompt in the doc.</Muted>
          )}
        </Section>

        <Section title="Lesson cards" count={p.cards.length}>
          <ol className="flex flex-col gap-4">
            {p.cards.map((c) => (
              <li key={c.id}>
                <p className="mb-1 font-semibold">
                  {c.n}. <Inline text={c.title} />
                  {c.label !== `Card ${c.n}: ${c.title}` && <Muted> (label: {c.label.replace(/:.*$/, "")})</Muted>}
                </p>
                {c.body.map((b, i) => (
                  <p key={i} className="mb-1.5">
                    <Inline text={b} />
                  </p>
                ))}
                {c.bullets.length > 0 && (
                  <ul className="mb-1.5 list-disc pl-5">
                    {c.bullets.map((b, i) => (
                      <li key={i}>
                        <Inline text={b} />
                      </li>
                    ))}
                  </ul>
                )}
                {c.table && <TableView t={c.table} />}
                {c.whatToDo && (
                  <p className="mt-1.5 rounded-control bg-surface-muted px-3 py-2">
                    <span className="font-semibold">What to do: </span>
                    <Inline text={c.whatToDo} />
                  </p>
                )}
              </li>
            ))}
          </ol>
        </Section>

        <Section title={COMPARE_LABEL[p.compare?.kind ?? "back-home"]}>
          {p.compare ? <TableView t={p.compare} /> : <Muted>None in the doc (compare = null).</Muted>}
        </Section>

        <Section title={p.phrasesHeading || "Phrase bank"} count={p.phrases.length}>
          {p.phrases.length ? (
            <ul className="flex flex-col gap-1.5">
              {p.phrases.map((ph, i) => (
                <li key={i}>
                  “<Inline text={ph.text} />”{ph.note && <Muted> ({ph.note})</Muted>}
                </li>
              ))}
            </ul>
          ) : (
            <Muted>None in the doc.</Muted>
          )}
        </Section>

        <Section title="Before and after" count={p.beforeAfter.length}>
          {p.beforeAfter.length ? (
            <ol className="flex flex-col gap-3">
              {p.beforeAfter.map((b, i) => (
                <li key={i} className="grid gap-1 sm:grid-cols-2 sm:gap-3">
                  <p>
                    <Muted>Before </Muted>
                    <Inline text={b.before} />
                  </p>
                  <p>
                    <Muted>After </Muted>
                    <Inline text={b.after} />
                    {b.note && (
                      <span className="block text-[0.88rem] text-ink-muted">
                        <Inline text={b.note} />
                      </span>
                    )}
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <Muted>None in the doc.</Muted>
          )}
        </Section>

        <Section title={`Story: ${p.story.title}`}>
          <p className="mb-2 text-[0.78rem] font-medium uppercase tracking-[0.08em] text-ink-muted">{p.story.composite ? "Composite story" : "True story"}</p>
          {p.story.body.map((b, i) => (
            <p key={i} className="mb-2">
              <Inline text={b} />
            </p>
          ))}
          {p.story.lesson && (
            <p className="font-semibold">
              Lesson: <Inline text={p.story.lesson} />
            </p>
          )}
          {p.story.founderNote && (
            <p className="mt-2 text-[0.9rem] text-ink-muted">
              <Inline text={p.story.founderNote} />
            </p>
          )}
        </Section>

        <Section title="Quiz" count={p.quiz.length}>
          <ol className="flex flex-col gap-3">
            {p.quiz.map((q, i) => (
              <li key={q.id}>
                <p className="font-medium">
                  {i + 1}. <Inline text={q.question} />
                  <Muted> · {q.kind}</Muted>
                </p>
                <ul className="pl-5">
                  {q.options.map((o, j) => (
                    <li key={j} className={j === q.answerIndex ? "font-semibold text-accent" : ""}>
                      {j === q.answerIndex ? "✓ " : "· "}
                      <Inline text={o} />
                    </li>
                  ))}
                </ul>
                {q.why && (
                  <p className="pl-5 text-[0.9rem] text-ink-muted">
                    Why: <Inline text={q.why} />
                  </p>
                )}
              </li>
            ))}
          </ol>
        </Section>

        {p.roleplay && (
          <Section title="Role-play">
            <dl className="mb-3 grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1.5 text-[0.95rem]">
              {(
                [
                  ["Scene", p.roleplay.scene],
                  ["Goal", p.roleplay.goal],
                  ["Persona", p.roleplay.persona],
                  ["Twist", p.roleplay.twist],
                  ["Pass", p.roleplay.pass],
                  ["Opening line", p.roleplay.openingLine],
                  ["Feedback", p.roleplay.feedbackTemplates],
                  ...Object.entries(p.roleplay.extra),
                ] as [string, string | null][]
              )
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-ink-muted">{k}</dt>
                    <dd>
                      <Inline text={v!} />
                    </dd>
                  </div>
                ))}
            </dl>
            {p.roleplay.branches.length > 0 && (
              <ul className="mb-3 list-disc pl-5">
                {p.roleplay.branches.map((b, i) => (
                  <li key={i}>
                    <Inline text={b} />
                  </li>
                ))}
              </ul>
            )}
            {p.roleplay.rubric.length > 0 ? (
              <TableView
                t={{
                  columns: p.roleplay.rubricColumns,
                  rows: p.roleplay.rubric.map((r) => (r.bands ? [r.area, ...Object.values(r.bands)] : [r.area, r.good])),
                }}
              />
            ) : (
              <Muted>No scoring table in the doc.</Muted>
            )}
          </Section>
        )}
        {p.drill && (
          <Section title="Drill">
            {p.drill.text.map((t, i) => (
              <p key={i}>
                <Inline text={t} />
              </p>
            ))}
          </Section>
        )}

        <Section title={p.dailyDrillsHeading || "Daily drills"} count={p.dailyDrills.length}>
          <ol className="list-decimal pl-5">
            {p.dailyDrills.map((d, i) => (
              <li key={i}>
                <Inline text={d} />
              </li>
            ))}
          </ol>
        </Section>

        <Section title={p.assignment.heading}>
          {p.assignment.text.map((t, i) => (
            <p key={i}>
              <Inline text={t} />
            </p>
          ))}
        </Section>

        <Section title="Checkpoint">
          <p className="mb-1">
            <Muted>{p.checkpoint.kind === "automatic" ? "Measured by the app: " : "Self-rating: "}</Muted>
            <Inline text={p.checkpoint.question} />
          </p>
          {p.checkpoint.kind === "self-rating" && (
            <p className="mb-1 text-[0.9rem] text-ink-muted">
              Scale: {p.checkpoint.scale.join(" · ")}
              {!p.checkpoint.scaleFromContent && " (default)"}
            </p>
          )}
          {p.checkpoint.proof && (
            <p>
              <Muted>Proof: </Muted>
              <Inline text={p.checkpoint.proof} />
            </p>
          )}
          {p.checkpoint.note && <p className="text-[0.9rem] text-ink-muted">{p.checkpoint.note}</p>}
        </Section>

        {p.unparsed.length > 0 && (
          <Section title="Unparsed" count={p.unparsed.length}>
            {p.unparsed.map((u, i) => (
              <div key={i} className="mb-2">
                <p className="text-[0.85rem] text-ink-muted">{u.section}</p>
                <pre className="whitespace-pre-wrap text-[0.85rem]">{u.text}</pre>
              </div>
            ))}
          </Section>
        )}
      </div>
    </main>
  );
}
