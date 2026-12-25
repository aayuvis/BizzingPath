"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** The old address of Coach, for anybody who saved it. */
export default function Moved() {
  const router = useRouter();
  useEffect(() => router.replace("/coach"), [router]);
  return <main className="grid min-h-dvh place-items-center"><Link href="/coach" className="text-accent underline underline-offset-4">Open Coach</Link></main>;
}
