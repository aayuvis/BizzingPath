"use client";
import { useCallback, useEffect, useState } from "react";
import { SwipeDoor } from "@/components/feed/SwipeDoor";
import { US_DAYS, type UsDay } from "@/lib/course";
import { NO_COURSE, type CourseLog } from "@/lib/course-log";
import { useKey } from "@/lib/lesson/state";
import { dayNumber } from "@/lib/today";
import { CourseDays, CourseHero } from "./CourseHero";
import { UsRun } from "./UsRun";

export function UsView({ photo }: { photo: React.ReactNode }) {
  const log = useKey<CourseLog>("bp_course", NO_COURSE), [day, setDay] = useState<UsDay | null>(null);
  const open = useCallback((id: string | null) => setDay(US_DAYS.find((d) => d.id === id) ?? null), []), close = useCallback(() => setDay(null), []);
  useEffect(() => { const id = new URLSearchParams(location.search).get("step"); queueMicrotask(() => open(id)); }, [open]); // a program opens its own day
  if (!log) return <div className="min-h-[80dvh]" aria-busy="true" />;
  const today = dayNumber(), done = log.americanisms ?? {};
  return (
    <>
      <CourseHero id="americanisms" done={done} today={today} photo={photo} open={open} />
      <SwipeDoor href="/swipe/speak" line="Words, sounds, sayings, small talk." photos={["/art/culture-days.webp", "/art/culture-talk.webp", "/art/culture-sayings.webp"]} className="mt-3" />
      <CourseDays id="americanisms" done={done} open={open} />
      {day && <UsRun key={day.id} day={day} today={today} onClose={close} />}
    </>
  );
}
