import { loadReport } from "@/lib/content/load";

export default function Report() {
  return (
    <main className="mx-auto max-w-[1100px] px-5 py-6">
      <h1 className="mb-4 text-[1.6rem] font-semibold">Converter report</h1>
      <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-card border border-line bg-surface p-4 text-[0.82rem] leading-relaxed">
        {loadReport()}
      </pre>
    </main>
  );
}
