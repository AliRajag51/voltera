"use client";

import { useEffect, useState } from "react";
import { Clock3 } from "lucide-react";
import { CUTOFF_NOTE, clockParts, holidayNote, shipState } from "@/lib/ship-cutoff";

/*
 * Live same-day shipping countdown, under Add to Cart and in the cart.
 * Before 3 PM CT on a shipping day it counts to today's cutoff; after it, at
 * weekends and on carrier holidays it counts to the next one and says when an
 * order placed now ships. The server renders the plain promise (it cannot know
 * the visitor's second); the clock starts in the browser.
 */
function useShipState() {
  const [state, setState] = useState(null);
  useEffect(() => {
    const tick = () => {
      const next = shipState(new Date());
      setState(Number.isFinite(next.msLeft) ? { ...next, holiday: holidayNote(new Date()) } : null);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);
  return state;
}

export default function ShipTodayTimer({ className = "" }) {
  const state = useShipState();
  const clock = state ? clockParts(state.msLeft) : null;

  return (
    <div
      className={`border-primary/10 bg-primary-soft flex items-start gap-3 rounded-xl border px-3.5 py-3 ${className}`}
    >
      <Clock3
        aria-hidden="true"
        size={18}
        strokeWidth={2}
        className="text-secondary-dark mt-0.5 shrink-0"
      />
      <div className="min-w-0">
        <p className="text-primary m-0 font-sans text-[14px] leading-snug">
          {state && clock ? (
            state.sameDay ? (
              <>
                Order within{" "}
                <strong className="tabular-nums">
                  {clock.h}h {clock.m}m {clock.s}s
                </strong>{" "}
                to ship <strong>today</strong>
              </>
            ) : (
              <>
                Order now, ships <strong>{state.when}</strong>
                <span className="text-muted">
                  {" "}
                  · next cutoff in{" "}
                  <strong className="text-primary tabular-nums">
                    {clock.h}h {clock.m}m {clock.s}s
                  </strong>
                </span>
              </>
            )
          ) : (
            <strong>Same-day shipping, Mon–Sat</strong>
          )}
        </p>
        {state?.holiday ? (
          <p className="m-0 mt-1 font-sans text-[12.5px] leading-snug font-semibold text-[#80590F]">
            {state.holiday}
          </p>
        ) : (
          <p className="text-muted m-0 mt-0.5 font-sans text-[12px] leading-snug">
            {CUTOFF_NOTE}
          </p>
        )}
      </div>
    </div>
  );
}
