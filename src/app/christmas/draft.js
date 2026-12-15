import { notFound } from "next/navigation";

/*
 * The Christmas pages are DRAFTS: the gifts, prices and restrictions in
 * src/app/home-preview/gifts.js are samples with nothing behind them in
 * WooCommerce, and the browser receives all nine. So on the live site they open
 * only through the link shared with the client (?preview=client) and are "not
 * found" without it. Once the real gifts come from the server, remove this
 * check, the pages' `robots` and DRAFT_QUERY.
 */

export const DRAFT_QUERY = "?preview=client";

const isPreview = process.env.VERCEL_ENV
  ? process.env.VERCEL_ENV !== "production"
  : process.env.NODE_ENV !== "production";

/**
 * Lets a draft visitor in and returns the campaign day to show: day 3 by
 * default, ?day=0 to 10 for another (0 = before, 10 = after), or null for
 * ?day=live, the real clock.
 */
export function draftDay({ day, preview }) {
  if (!isPreview && preview !== "client") notFound();
  if (day === "live") return null;
  return /^([0-9]|10)$/.test(day ?? "") ? Number(day) : 3;
}
