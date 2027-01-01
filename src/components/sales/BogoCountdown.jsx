"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCatalog } from "@/context/CatalogContext";
import { BOGO_ENDS_AT } from "@/lib/bogo-end";
import { PROMO_NAME, PROMO_PERCENT, promoLive } from "@/lib/promo";

/*
 * Live "BOGO ends in" countdown, sized to sit beside the 8X Testing badge in
 * the landing hero. Counts to BOGO_ENDS_AT (Dec 31, 11:59 PM PT) and is gone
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
  const { bogoEnded } = useCatalog();
  const [left, setLeft] = useState(null);

  useEffect(() => {
    if (bogoEnded) return undefined;
    const tick = () => setLeft(BOGO_ENDS_AT - Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [bogoEnded]);

  if (bogoEnded || (left !== null && left <= 0)) {
    // After the BOGO: the sitewide promotion in the same card, with no end date (client, 2027-01-01).
    if (!promoLive()) return null;
    return (
      <Link
        href="/sales"
        aria-label={`${PROMO_NAME}: ${PROMO_PERCENT}% off everything, applied at checkout. Shop the sale.`}
        className={`bogo-countdown inline-flex flex-col justify-center gap-1 shrink rounded-[14px] px-2.5 py-2 sm:gap-1.5 sm:px-5 sm:rounded-[16px] sm:py-3 ${className}`}
      >
        <span className="bogo-countdown-kicker font-heading text-[10px] leading-none font-extrabold tracking-[0.14em] whitespace-nowrap uppercase sm:text-[13px]">
          {PROMO_NAME}
        </span>
        <span className="font-heading text-[16px] leading-none font-extrabold whitespace-nowrap sm:text-[26px]">
          {PROMO_PERCENT}% OFF
        </span>
      </Link>
    );
  }
  const parts = left === null ? null : partsLeft(left);

  return (
    <Link
      href="/sales"
      title="Buy 1, get 1 free ends Dec 31, 11:59 PM PT"
      aria-label="Buy 1, get 1 free ends December 31 at 11:59 PM Pacific. Shop the sale."
      className={`bogo-countdown inline-flex flex-col justify-center gap-1 shrink rounded-[14px] px-2.5 py-2 sm:gap-1.5 sm:px-5 sm:rounded-[16px] sm:py-3 ${className}`}
    >
      <span className="bogo-countdown-kicker font-heading text-[10px] leading-none font-extrabold tracking-[0.14em] whitespace-nowrap uppercase sm:text-[13px]">
        BOGO ends in
      </span>
      <span aria-hidden="true" className="font-heading flex items-baseline gap-0.5 leading-none font-extrabold whitespace-nowrap tabular-nums sm:gap-1.5">
        {(parts ?? partsLeft(0)).map(([value, unit], i) => (
          <span key={unit} className="flex items-baseline">
            {/* Fixed slot per number: the font's digits differ in width, so the card would grow and shrink each second. */}
            <span className={`inline-block text-center text-[16px] sm:text-[26px] ${i === 0 ? "min-w-[1.2ch]" : "w-[2.1ch] sm:w-[2.3ch]"}`}>
              {parts ? (i === 0 ? value : pad(value)) : "--"}
            </span>
            <span className="bogo-countdown-unit ml-px text-[10px] font-bold sm:text-[13px]">{unit}</span>
          </span>
        ))}
      </span>
    </Link>
  );
}
