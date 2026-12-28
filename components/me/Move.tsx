"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Brand } from "@/components/brand/Mark";
import { buttonClass } from "@/components/ui/Button";
import { APP, shareUrl } from "@/lib/base";
import { shareLink } from "@/lib/native";
import { exportCode, importCode } from "@/lib/lesson/state";

/** On the old device: a link that carries your place. The part after # never reaches a server. */
export function MoveLink() {
  const [said, setSaid] = useState("");
  const share = async () => {
    const url = shareUrl(`/move/#${exportCode()}`);
    if (APP) return void (await shareLink(url));
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ title: "Uprooters Club", url });
      else {
        await navigator.clipboard.writeText(url);
        setSaid("Link copied. Open it on the other device.");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setSaid("Couldn’t copy the link in this browser.");
    }
  };
  return (
    <>
      <button type="button" onClick={share} className={buttonClass("secondary", "w-full sm:w-auto")}>Get my link</button>
      <p role="status" className="mt-2 min-h-6 text-[0.9rem] text-ink-muted">{said}</p>
      {APP && <PasteLink />}
    </>
  );
}

/** In the apps a link opens the website, so the way in from another device is to paste it here. */
function PasteLink() {
  const router = useRouter();
  const [text, setText] = useState("");
  const code = text.split("#")[1]?.trim();
  return (
    <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (code) router.push(`/move/#${code}`); }}>
      <input aria-label="Paste your link" placeholder="Paste your link" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" autoCapitalize="none" className="min-h-12 min-w-0 flex-1 rounded-control border border-line bg-surface px-4 placeholder:text-ink-muted" />
      <button type="submit" disabled={!code} className={buttonClass("secondary")}>Open</button>
    </form>
  );
}

const onHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

/** On the new device: nothing is replaced until you say so. */
export function MoveHere() {
  const router = useRouter();
  const code = useSyncExternalStore(onHash, () => location.hash.slice(1), () => null);
  const [bad, setBad] = useState(false);
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[560px] flex-col justify-center px-5 py-10">
      <Brand className="mb-10" />
      {code === null ? null : !code || bad ? (
        <>
          <h1 className="mb-4 text-[2.6rem]">This link isn’t complete</h1>
          <p className="mb-8 text-ink-muted">Get a new one on your other device: Me, then “Get my link”.</p>
          <Link href="/today" className={buttonClass("primary", "w-full")}>Go to Today</Link>
        </>
      ) : (
        <>
          <h1 className="mb-4 text-[2.6rem]">Carry on here?</h1>
          <p className="mb-8 text-ink-muted">Your lessons, map and phrases will open on this device. Anything Uprooters Club already keeps here is replaced.</p>
          <button type="button" onClick={() => (importCode(code) ? router.replace("/today") : setBad(true))} className={buttonClass("primary", "w-full")}>Carry on here</button>
          <Link href="/today" className={buttonClass("ghost", "mt-2 w-full")}>Keep this device as it is</Link>
        </>
      )}
    </main>
  );
}
