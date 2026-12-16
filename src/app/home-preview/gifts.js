/*
 * Countdown to Christmas, December 17 to 25, 2026: one Daily Drop unlocks every
 * midnight Central Time and lasts 24 hours. What is in each box comes from
 * WordPress (src/lib/wp/daily-drops.js); this file holds only the calendar.
 */

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
export const DAYS = 9;
const FIRST = 17;

// Central Time is UTC-6 for all of December, so midnight is 06:00 UTC.
export const opensAt = (day) => Date.UTC(2026, 11, FIRST + day - 1, 6);

/** 0 before the first drop, 1 to 9 while it runs, 10 once it is over. */
export const dayAt = (now) =>
  Math.max(0, Math.min(DAYS + 1, Math.floor((now - opensAt(1)) / DAY) + 1));

/** The same time of day, moved to campaign day 0 to 10 (for the preview). */
export const simulate = (now, day) => opensAt(day) + ((((now - 6 * HOUR) % DAY) + DAY) % DAY);

/** [["2","days"],["04","hours"],...] until a moment. Days only when needed. */
export function countdown(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const pad = (n) => String(n).padStart(2, "0");
  const days = Math.floor(s / 86400);
  return [
    ...(days > 0 ? [[String(days), days === 1 ? "day" : "days"]] : []),
    [pad(Math.floor((s % 86400) / 3600)), "hours"],
    [pad(Math.floor((s % 3600) / 60)), "min"],
    [pad(s % 60), "sec"],
  ];
}

/** The nine boxes: their day and paper, never what is inside. */
export const GIFTS = ["red", "ice", "green", "gold", "ice", "red", "gold", "green", "red"].map(
  (wrap, i) => ({ wrap, day: i + 1, date: FIRST + i }),
);
