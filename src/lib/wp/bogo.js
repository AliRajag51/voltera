import "server-only";
import { unstable_cache } from "next/cache";
import { getCatalog } from "./catalog";
import { getActiveDrops } from "./daily-drops";
import { storeApi } from "./store-api";
import { bogoEnded } from "@/lib/bogo-end";

/*
 * Is a buy-one-get-one offer running right now?
 *
 * The offer lives in a WooCommerce discount plugin that does not publish its
 * rules, so this asks the only thing that is always right: the cart. It puts
 * two of one ordinary product in a throwaway guest cart and sees whether
 * WooCommerce gives one away. Nothing is ordered; the cart simply expires.
 *
 * Only a real answer is ever remembered. Anything that stops the question being
 * asked properly (WordPress slow, catalogue incomplete) is thrown instead, so a
 * hiccup can never be mistaken for "no offer" and empty the sales page.
 */

const CHECK_EVERY_SECONDS = 600;
const TOO_OLD_MS = 60 * 60 * 1000;
const REST_AFTER_FAILURE_MS = 60 * 1000;

/** Bac Water and other supplies are never part of the BOGO. */
export const isBogoProduct = (product) => product.form !== "supplies";

/**
 * What two of one product get, or null for no offer. Throws if its cart line
 * cannot be read.
 *
 *   "match"  a free one is added for each one bought (the two become four)
 *   "mix"    the cheaper item of every two is free (two, paying for one)
 */
async function offerOn(id) {
  const { token } = await storeApi("/cart", { retry: false });
  const { data } = await storeApi("/cart/add-item", {
    method: "POST",
    body: { id, quantity: 2 },
    token,
  });

  const lines = (data?.items || []).filter((item) => item.id === id);
  if (!lines.length) throw new Error("BOGO check: the test item is not in the cart.");

  // Either a line of this product is free, or its units cost half on average.
  const live = lines.some((item) => {
    const full = Number(item.prices?.regular_price) * Number(item.quantity);
    const pays = Number(item.totals?.line_total);
    return full > 0 && Number.isFinite(pays) && pays <= full * 0.55;
  });
  if (!live) return null;
  return lines.reduce((sum, item) => sum + Number(item.quantity), 0) > 2 ? "match" : "mix";
}

async function askCart() {
  // A Daily Drop has no BOGO, so it says nothing about the offer.
  const [catalog, drops] = await Promise.all([getCatalog(), getActiveDrops()]);
  const ids = catalog
    .filter(
      (item) =>
        isBogoProduct(item) &&
        !drops.has(item.variants[0]?.wooId) &&
        item.variants.length === 1 &&
        item.variants[0].available &&
        item.variants[0].price > 0,
    )
    // Products a guest may buy come first.
    .sort((a, b) => Number(a.membersOnly) - Number(b.membersOnly))
    .map((item) => item.variants[0].wooId);
  if (!ids.length) throw new Error("BOGO check: no product to test with.");

  // "No" has to be confirmed with a second product before it is believed.
  let offer = await offerOn(ids[0]);
  if (!offer && ids.length > 1) offer = await offerOn(ids[1]);
  return { offer, at: Date.now() };
}

let asking = null;
let failedAt = 0;

/**
 * One question at a time, and a rest after a failed one, so that busy pages
 * never pile checks onto a WordPress that is already slow.
 */
async function checkCart() {
  if (asking) return asking;
  if (Date.now() - failedAt < REST_AFTER_FAILURE_MS) {
    throw new Error("the last check failed; waiting before another.");
  }
  asking = askCart()
    .catch((error) => {
      failedAt = Date.now();
      throw error;
    })
    .finally(() => {
      asking = null;
    });
  return asking;
}

const cachedCheck = unstable_cache(checkCart, ["bogo-live-v3"], {
  revalidate: CHECK_EVERY_SECONDS,
});

/** "match", "mix", or null: no offer, or it cannot be checked. */
export async function getBogoOffer() {
  // The announced end has passed: no offer on the site, whatever the cart says.
  if (bogoEnded()) return null;
  try {
    const saved = await cachedCheck();
    // A failed refresh keeps the last answer; do not lean on it for long.
    if (Date.now() - saved.at < TOO_OLD_MS) return saved.offer;
    return (await checkCart()).offer;
  } catch (error) {
    console.error("BOGO check failed:", error?.message);
    return null;
  }
}

export async function isBogoLive() {
  return Boolean(await getBogoOffer());
}

/**
 * For every page: true when the offer is known to be running, without keeping
 * the page waiting. The answer is nearly always saved already; when it is not,
 * this says false and the browser asks /api/bogo.
 */
export async function isBogoKnownLive(waitMs = 400) {
  let timer;
  const tooSlow = new Promise((resolve) => {
    timer = setTimeout(() => resolve(false), waitMs);
  });
  const live = await Promise.race([isBogoLive(), tooSlow]);
  clearTimeout(timer);
  return live;
}
