"use client";
import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

// A static site cannot redirect on the server, so the browser does it.
// Today sends a first visit on to /start.
export default function Root() {
  const router = useRouter();
  useEffect(() => router.replace("/today"), [router]);
  return (
    <main className="grid min-h-dvh place-items-center">
      <Link href="/today" className="text-accent underline underline-offset-4">Open Uprooters Club</Link>
    </main>
  );
}
