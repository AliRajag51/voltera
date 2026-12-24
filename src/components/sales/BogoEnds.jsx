"use client";

import { useEffect, useState } from "react";

/*
 * When the BOGO offer ends, as the client announced it: Dec 26, 11:59 PM
 * Pacific (2026-12-27 07:59 UTC). Only the wording: WordPress's BOGO rule has
 * no end date and must be switched off there. After the moment passes the
 * line shows `fallback` (or nothing), so the site never shows an old date.
 */

export const BOGO_ENDS_AT = Date.UTC(2026, 11, 27, 7, 59, 0);
export const BOGO_ENDS_TEXT = "Ends Dec 26, 11:59 PM PT";

export default function BogoEnds({ children = BOGO_ENDS_TEXT, fallback = null }) {
  const [over, setOver] = useState(false);

  useEffect(() => {
    const left = BOGO_ENDS_AT - Date.now();
    if (left <= 0) {
      setOver(true);
      return undefined;
    }
    // Timers cap at ~24.8 days; the offer ends well before that.
    const id = setTimeout(() => setOver(true), Math.min(left, 2 ** 31 - 1));
    return () => clearTimeout(id);
  }, []);

  return over ? fallback : children;
}
