import { CUTOUTS } from "@/data/cutouts";

/*
 * Nine days of mystery gifts, December 17 to 25, 2026 (client, 2026-12-15):
 * one gift unlocks every midnight Central Time and lasts 24 hours.
 *
 * DRAFT: every offer below is a SAMPLE so the design can be judged. None of
 * them exists in WooCommerce, and no discount is applied anywhere. The real
 * gifts must come from WordPress before this goes live: the offer, and a
 * server that never sends a locked day's contents to the browser.
 */

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
export const DAYS = 9;
const FIRST = 17;

// Central Time is UTC-6 for all of December, so midnight is 06:00 UTC.
export const opensAt = (day) => Date.UTC(2026, 11, FIRST + day - 1, 6);

/** 0 before the first gift, 1 to 9 while it runs, 10 once it is over. */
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

const bacWater = "/pngs/vials/bac-water-10ml.png";

const VIAL_TERMS = ["Limit one per customer", "Cannot be combined with Buy 1, Get 1 Free"];
const ORDER_TERMS = ["Limit one order per customer", "US addresses only"];

/*
 * percent + slug + strength: priced from the live catalogue.
 * terms: its restrictions, also SAMPLES until the client sends the real ones.
 * ticket: a gift with no vial; its card rises out of the box instead.
 */
export const GIFTS = [
  { wrap: "red", name: "VLS-3RT 10MG", percent: 25, slug: "vls-3rt", strength: "10mg", art: [CUTOUTS["vls-3rt"]] },
  { wrap: "ice", name: "2-day shipping", deal: "free today", note: "On every order, with no minimum.", ticket: ["truck", "Free", "2-day shipping"] },
  { wrap: "green", name: "GHK-Cu 100MG", percent: 30, slug: "ghk-cu", strength: "100mg", art: [CUTOUTS["ghk-cu"]] },
  { wrap: "gold", name: "Bac Water 10ML", deal: "free today", note: "One bottle added to every order.", art: [bacWater] },
  { wrap: "ice", name: "Tesamorelin 10MG", percent: 25, slug: "tesamorelin-10mg", strength: "10mg", art: [CUTOUTS.tesamorelin] },
  { wrap: "red", name: "The whole store", deal: "10% off", note: "Every vial, spray and serum.", ticket: ["percent", "10% off", "everything"] },
  { wrap: "gold", name: "MOTS-c 10MG", percent: 30, slug: "mots-c", strength: "10mg", art: [CUTOUTS["mots-c"]] },
  { wrap: "green", name: "VLS-2TRZ 10MG", percent: 30, slug: "vls-2-trz", strength: "10mg", art: [CUTOUTS["vls-2trz"]] },
  { wrap: "red", name: "A free vial", deal: "with your order", note: "Choose one 10MG vial free on orders over $250.", art: [CUTOUTS.tesamorelin, CUTOUTS["vls-3rt"], CUTOUTS["vls-2trz"]] },
]
  .map((gift) => ({ terms: gift.percent || gift.art?.length > 1 ? VIAL_TERMS : ORDER_TERMS, ...gift }))
  .map((gift, i) => ({ ...gift, day: i + 1, date: FIRST + i }));
