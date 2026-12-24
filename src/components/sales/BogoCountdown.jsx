"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BOGO_ENDS_AT } from "./BogoEnds";

/*
 * Live "BOGO ends in" countdown, sized to sit beside the 8X Testing badge in
 * the landing hero. Counts to BOGO_ENDS_AT (Dec 26, 11:59 PM PT) and is gone
 * once that moment passes. The numbers appear after the page loads, so the
 * server and the browser never disagree about the time.
 */

const pad = (n) => String(n).padStart(2, "0");

function partsLeft(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [
    [Math.floor(s / 86400), "d"],
    [Math.floor((s % 86400) / 3600), "h"],
    [Math.floor((s % 3600) / 60), "m"],
    [s % 60, "s"],
  ];
}

export default function BogoCountdown({ className = "" }) {
  const [left, setLeft] = useState(null);

  useEffect(() => {
    const tick = () => setLeft(BOGO_ENDS_AT - Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  if (left !== null && left <= 0) return null;
  const parts = left === null ? null : partsLeft(left);

  return (
    <Link
      href="/sales"
      title="Buy 1, get 1 free ends Dec 26, 11:59 PM PT"
      aria-label="Buy 1, get 1 free ends December 26 at 11:59 PM Pacific. Shop the sale."
      className={`bogo-countdown inline-flex flex-col justify-center gap-1 rounded-[14px] px-3 py-2 sm:gap-1.5 sm:rounded-[16px] sm:px-5 sm:py-3 ${className}`}
    >
      <span className="bogo-countdown-kicker font-heading text-[10px] leading-none font-extrabold tracking-[0.14em] whitespace-nowrap uppercase sm:text-[13px]">
        BOGO ends in
      </span>
      <span aria-hidden="true" className="font-heading flex items-baseline gap-1 leading-none font-extrabold whitespace-nowrap tabular-nums sm:gap-1.5">
        {(parts ?? partsLeft(0)).map(([value, unit], i) => (
          <span key={unit} className="flex items-baseline">
            <span className="text-[17px] sm:text-[26px]">{parts ? (i === 0 ? value : pad(value)) : "--"}</span>
            <span className="bogo-countdown-unit ml-px text-[10px] font-bold sm:text-[13px]">{unit}</span>
          </span>
        ))}
      </span>
    </Link>
  );
}
