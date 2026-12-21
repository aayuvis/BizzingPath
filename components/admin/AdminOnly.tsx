import { Suspense, type ReactNode } from "react";
import { adminAccess } from "@/lib/admin";

/**
 * Every admin page renders its content through this gate, at request time.
 * (A layout-only check is not enough: segments can be fetched on their own.)
 */
export function AdminOnly({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-[1100px] px-5 py-6 text-ink-muted">Loading…</p>}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}

async function Gate({ children }: { children: ReactNode }) {
  const access = await adminAccess();
  if (access.ok) return <>{children}</>;
  return (
    <main className="mx-auto max-w-[720px] px-5 py-12">
      <h1 className="mb-3 text-[1.6rem] font-semibold">Admin only</h1>
      <p className="text-ink-muted">{access.why}</p>
    </main>
  );
}
