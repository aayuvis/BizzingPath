"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** An old address, for anybody who saved it. */
export function Moved({ to, name }: { to: string; name: string }) {
  const router = useRouter();
  useEffect(() => router.replace(to), [router, to]);
  return <main className="grid min-h-dvh place-items-center"><Link href={to} className="text-accent underline underline-offset-4">{name}</Link></main>;
}
