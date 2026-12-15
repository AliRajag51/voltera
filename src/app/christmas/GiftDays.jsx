"use client";

import { useEffect, useState } from "react";
import { NineGifts } from "@/app/home-preview/Christmas";
import { dayAt, simulate } from "@/app/home-preview/gifts";

/** The home preview's nine gifts on the real clock, or on `previewDay`. */
export default function GiftDays({ serverNow, previewDay = null }) {
  const [real, setReal] = useState(serverNow);
  const [opened, setOpened] = useState([]); // the days unwrapped so far

  useEffect(() => {
    const tick = () => setReal(Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const now = previewDay === null ? real : simulate(real, previewDay);
  const day = dayAt(now);

  return (
    <NineGifts
      day={day}
      now={now}
      opened={opened}
      onOpen={(d) => setOpened((days) => [...days, d])}
    />
  );
}
