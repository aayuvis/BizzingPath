"use client";
/** A short clip of the film, sent through the phone's own share sheet; where there is none, it downloads. */
import { useState } from "react";
import { Share2 } from "lucide-react";
import { APP, asset, shareUrl } from "@/lib/base";
import { shareLink } from "@/lib/native";
import type { FilmInfo } from "./Film";

export function Share({ film, label: idle = "Share a clip" }: { film: Pick<FilmInfo, "id" | "line">; label?: string }) {
  const [state, setState] = useState<"idle" | "busy" | "ready" | "saved" | "off">("idle");
  const [file, setFile] = useState<File | null>(null);
  const link = () => shareUrl(`/watch/?film=${film.id}`);
  const send = async () => {
    if (APP) return void (await shareLink(link(), film.line));
    try {
      let f = file;
      if (!f) {
        setState("busy");
        const r = await fetch(asset(`/watch/clip/${film.id}.mp4`));
        if (!r.ok) throw new Error(String(r.status));
        f = new File([await r.blob()], `${film.id}.mp4`, { type: "video/mp4" });
        setFile(f);
      }
      if (navigator.canShare?.({ files: [f] })) {
        try {
          await navigator.share({ files: [f], text: `${film.line} ${link()}` });
          setState("idle");
        } catch (e) {
          // the tap grew too old while the clip came down: it is here now, one more tap sends it
          setState((e as Error).name === "NotAllowedError" ? "ready" : "idle");
        }
        return;
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(f);
      a.download = f.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
      await navigator.clipboard?.writeText(link()).catch(() => {});
      setState("saved");
    } catch {
      setState("off");
    }
  };
  const label = { idle, busy: "Getting the clip…", ready: "Send it", saved: "Clip saved, link copied", off: "No connection. Try again" }[state];
  return <button type="button" onClick={() => void send()} disabled={state === "busy"} className="inline-flex min-h-14 items-center gap-3 rounded-control bg-surface-muted px-6 font-bold"><Share2 size={20} aria-hidden /><span aria-live="polite">{label}</span></button>;
}
