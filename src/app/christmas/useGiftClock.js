"use client";

import { useEffect, useState } from "react";
import { dayAt, simulate } from "@/app/home-preview/gifts";

/**
 * The campaign day and time, ticking: the real clock, or on `previewDay`. It is
 * the server's clock (`serverNow`), so a computer set to the wrong time still
 * shows the right day, the one whose price the shop charges.
 */
export function useGiftClock(serverNow, previewDay) {
  const [real, setReal] = useState(serverNow);

  useEffect(() => {
    const ahead = serverNow - Date.now();
    const tick = () => setReal(Date.now() + ahead);
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [serverNow]);

  const now = previewDay === null ? real : simulate(real, previewDay);
  return { now, day: dayAt(now) };
}
