import Link from "next/link";

export const metadata = { title: "Admin", robots: { index: false, follow: false } };

/** Internal content browser: built only with ADMIN_BUILD=1, never published (next.config.ts). */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-[1100px] flex-wrap items-center gap-x-5 gap-y-1 px-5 py-3">
          <Link href="/admin/content" className="font-display text-[1.15rem] font-semibold">
            Uprooters Club · Content
          </Link>
          <nav className="flex gap-4 text-[0.9rem] text-ink-muted">
            <Link href="/admin/content">Packs</Link>
            <Link href="/admin/content/report">Report</Link>
            <Link href="/today">App</Link>
          </nav>
          <span className="ml-auto text-[0.75rem] text-ink-muted">Internal</span>
        </div>
      </header>
      {children}
    </div>
  );
}
