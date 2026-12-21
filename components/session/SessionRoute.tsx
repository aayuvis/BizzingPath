"use client";
import { useEffect, useState, type ReactNode } from "react";
import { SessionPlayer } from "./SessionPlayer";
import { DrivePlayer } from "./DrivePlayer";
import type { LessonPack } from "@/lib/content/schemas";
import { compose, type Moment } from "@/lib/sessions/compose";
import { advance, driveQueue } from "@/lib/sessions/advance";
import { buildScript } from "@/lib/sessions/drive";
import { dayNumber } from "@/lib/today";
import { usePath } from "@/lib/usePath";
import { useKey } from "@/lib/lesson/state";

/** Composes the session on the device from the user's lens and place, then plays it. */
export function SessionRoute({ moment }: { moment: Moment }) {
  const s = usePath();
  const heard = useKey<string[]>("bp_heard", []);
  // Composed once: finishing saves a new position, which must not swap the session under the Finish screen.
  const [player, setPlayer] = useState<ReactNode>(null);
  useEffect(() => {
    if (!s.ready || !heard || player) return;
    const { at } = s;
    const path = moment === "drive" ? driveQueue(s.path, at, heard) : s.path;
    const session = compose(moment, path, moment === "drive" ? { packId: path[0].id, cardsDone: 0, quizDone: 0 } : at, dayNumber());
    const packs: Record<string, LessonPack> = Object.fromEntries(session.packIds.map((id) => [id, path.find((p) => p.id === id)!]));
    const next = advance(session, path, at);
    const titles = Object.fromEntries(session.packIds.map((id) => [id, packs[id].title]));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- compose once, when the device state is first known
    setPlayer(
      moment === "drive" ? (
        <DrivePlayer lines={buildScript(session, packs)} titles={titles} />
      ) : (
        <SessionPlayer session={session} packs={packs} next={next} />
      ),
    );
  }, [s, heard, moment, player]);
  if (player) return player;
  return (
    <div className="grid min-h-dvh place-items-center bg-bg px-6 text-center text-ink-muted" aria-busy={!("error" in s && s.error)}>
      {"error" in s && s.error ? `Couldn’t load this session (${s.error}). Check your connection and reload.` : ""}
    </div>
  );
}
