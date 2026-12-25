import "server-only";
import { unstable_cache } from "next/cache";
import { CUTOUTS } from "@/data/cutouts";
import { DAYS, dayAt, opensAt } from "@/app/home-preview/gifts";
import { bridgeApi } from "./store-api";

/*
 * The Countdown to Christmas: one Daily Drop a day, from WordPress
 * (voltera-commerce/modules/daily-drop.php), which is also what charges the
 * price. The schedule includes days to come, so it stays on this server: only
 * drops that have opened are ever handed to a page.
 */

const CHECK_EVERY_SECONDS = 60;
const PATIENCE_MS = 2500;
const OFF = { enabled: false, days: [] };

/* The client's offers, for the preview pages until WordPress holds the
   schedule. 2026-12-20: VLS-3RT 10mg moved in on Monday the 21st and the rest
   moved up a day. Days 8 and 9 are still to come. Never sent to the browser early. */
const PLANNED = [
  [874, 25],
  [838, 47],
  [1204, 40],
  [2134, 50],
  [903, 25],
  [865, 18],
  [3624, 25],
].map(([id, price], i) => ({ date: `2026-12-${17 + i}`, items: [{ id, price }] }));

/* The vials, cut out, for the gift box. Others use their product photo. */
const ART = {
  874: CUTOUTS["mots-c"],
  838: "/pngs/vials/klow-80mg.png",
  1204: "/pngs/vials/nad-1000mg.png",
  2134: "/pngs/vials/tesamorelin-20mg.png",
  865: CUTOUTS["ghk-cu"],
  3624: "/pngs/vials/sermorelin-10mg.png",
  903: CUTOUTS["vls-3rt"],
  1734: "/pngs/vials/semax-10mg.png",
  1738: "/pngs/vials/selank-10mg.png",
  1182: CUTOUTS["vls-2trz"],
  149: "/pngs/vials/kpv-10mg.png",
};

const cachedSchedule = unstable_cache(
  async () => {
    try {
      const data = await bridgeApi("/daily-drops");
      return { enabled: data?.enabled === true, days: Array.isArray(data?.days) ? data.days : [] };
    } catch (error) {
      // WordPress does not have the offer (yet). Anything else is asked again.
      if (error?.status === 404) return OFF;
      throw error;
    }
  },
  ["daily-drops-v1"],
  { revalidate: CHECK_EVERY_SECONDS },
);

// Local testing only: a made-up schedule and moment, never on Vercel.
const testing = !process.env.VERCEL && process.env.DAILY_DROPS_TEST;

async function getSchedule() {
  if (testing) return JSON.parse(testing);
  let timer;
  const tooSlow = new Promise((resolve) => {
    timer = setTimeout(() => resolve(OFF), PATIENCE_MS);
  });
  const schedule = await Promise.race([
    cachedSchedule().catch((error) => {
      console.error("Daily drops could not be read:", error?.message);
      return OFF;
    }),
    tooSlow,
  ]);
  clearTimeout(timer);
  return schedule;
}

const started = Date.now();
/** The time, or the moment being tested, ticking. */
export function campaignNow() {
  const at = testing ? Number(process.env.DAILY_DROPS_AT) : 0;
  return at ? at + (Date.now() - started) : Date.now();
}

const dropsOn = (schedule, day) =>
  schedule.days.find((entry) => entry.date === `2026-12-${16 + day}`)?.items || [];

/** Variation or product ID => price, for the drops open at this moment. */
export async function getActiveDrops() {
  const schedule = await getSchedule();
  const day = dayAt(campaignNow());
  if (!schedule.enabled || day < 1 || day > DAYS) return new Map();
  return new Map(dropsOn(schedule, day).map((drop) => [Number(drop.id), Number(drop.price)]));
}

/** The product with today's prices; what it normally costs becomes the "was". */
export function withDrops(product, drops) {
  if (!drops.size || !product?.variants.some((variant) => drops.has(variant.wooId))) return product;
  const variants = product.variants.map((variant) => {
    const price = drops.get(variant.wooId);
    return price > 0 && price < variant.price
      ? { ...variant, price, compareAt: variant.price, dailyDrop: true }
      : variant;
  });
  // Its strength is the one shown first, so the badge and price are seen.
  const lead = variants.findIndex((variant) => variant.dailyDrop);
  return { ...product, variants, defaultVariant: lead >= 0 ? lead : product.defaultVariant };
}

function describe(drop, catalog) {
  for (const product of catalog) {
    const variant = product.variants.find((entry) => entry.wooId === Number(drop.id));
    if (!variant) continue;
    const amount = variant.label.toUpperCase();
    const named = product.name.toUpperCase().replace(/\s/g, "").includes(amount.replace(/\s/g, ""));
    const price = Number(drop.price);
    return {
      name: named ? product.name : `${product.name} ${amount}`,
      href: `/products/${product.slug}`,
      price,
      retail: variant.price,
      percent: Math.round((1 - price / variant.price) * 100),
      art: ART[variant.wooId] || variant.image,
    };
  }
  return null;
}

/**
 * What a page may know: whether the campaign is on, and what was in the box on
 * each day that has opened. `all` (administrators only) includes days to come;
 * `from` opens the first days early, for the client's preview.
 * `catalog` carries normal prices.
 */
export async function getCampaign(catalog, { all = false, from = 0 } = {}) {
  const schedule = await getSchedule();
  const days = schedule.days.length ? schedule.days : PLANNED;
  const now = campaignNow();
  const today = dayAt(now);
  // Nothing shows before the first midnight, so nobody puts off an order to wait
  // for it (client, 2026-12-16). Open pages still learn when to refresh.
  const on = schedule.enabled && today >= 1 && today <= DAYS;
  const drops = {};
  for (let day = 1; day <= (all ? DAYS : Math.min(Math.max(today, from), DAYS)); day += 1) {
    const items = dropsOn({ days }, day)
      .map((drop) => describe(drop, catalog))
      .filter(Boolean);
    if (items.length) drops[day] = items;
  }
  return { on, now, drops, changesAt: schedule.enabled && today <= DAYS ? opensAt(today + 1) : null };
}
