"use client";

import { useState } from "react";
import { NineGifts } from "@/app/home-preview/Christmas";
import { useGiftClock } from "./useGiftClock";

/** The nine days on the real clock, or on `previewDay`. */
export default function GiftDays({ serverNow, drops, previewDay = null }) {
  const { now, day } = useGiftClock(serverNow, previewDay);
  const [opened, setOpened] = useState([]); // the days unwrapped so far

  return (
    <NineGifts
      day={day}
      drops={drops}
      now={now}
      opened={opened}
      onOpen={(d) => setOpened((days) => [...days, d])}
    />
  );
}
