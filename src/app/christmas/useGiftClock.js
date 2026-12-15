"use client";

import { useEffect, useState } from "react";
import { dayAt, simulate } from "@/app/home-preview/gifts";

/** The campaign day and time, ticking: the real clock, or on `previewDay`. */
export function useGiftClock(serverNow, previewDay) {
  const [real, setReal] = useState(serverNow);

  useEffect(() => {
    const tick = () => setReal(Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const now = previewDay === null ? real : simulate(real, previewDay);
  return { now, day: dayAt(now) };
}
