"use client";

import { useState } from "react";
import { NineGifts } from "@/app/home-preview/Christmas";
import { useGiftClock } from "./useGiftClock";

/** The home preview's nine gifts on the real clock, or on `previewDay`. */
export default function GiftDays({ serverNow, previewDay = null }) {
  const { now, day } = useGiftClock(serverNow, previewDay);
  const [opened, setOpened] = useState([]); // the days unwrapped so far

  return (
    <NineGifts
      day={day}
      now={now}
      opened={opened}
      onOpen={(d) => setOpened((days) => [...days, d])}
    />
  );
}
