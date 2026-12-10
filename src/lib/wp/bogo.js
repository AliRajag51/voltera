import "server-only";
import { unstable_cache } from "next/cache";
import { getCatalog } from "./catalog";
import { storeApi } from "./store-api";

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

/** Bac Water and other supplies are never part of the BOGO. */
export const isBogoProduct = (product) => product.form !== "supplies";

/** True or false for one product; throws if its cart line cannot be read. */
async function givesOneAway(id) {
  const { token } = await storeApi("/cart", { retry: false });
  const { data } = await storeApi("/cart/add-item", {
    method: "POST",
    body: { id, quantity: 2 },
    token,
  });

  const lines = (data?.items || []).filter((item) => item.id === id);
  if (!lines.length) throw new Error("BOGO check: the test item is not in the cart.");

  // Either a line of this product is free, or its units cost half on average.
  return lines.some((item) => {
    const full = Number(item.prices?.regular_price) * Number(item.quantity);
    const pays = Number(item.totals?.line_total);
    return full > 0 && Number.isFinite(pays) && pays <= full * 0.55;
  });
}

async function checkCart() {
  const catalog = await getCatalog();
  const ids = catalog
    .filter(
      (item) =>
        isBogoProduct(item) &&
        item.variants.length === 1 &&
        item.variants[0].available &&
        item.variants[0].price > 0,
    )
    // Products a guest may buy come first.
    .sort((a, b) => Number(a.membersOnly) - Number(b.membersOnly))
    .map((item) => item.variants[0].wooId);
  if (!ids.length) throw new Error("BOGO check: no product to test with.");

  // "No" has to be confirmed with a second product before it is believed.
  let live = await givesOneAway(ids[0]);
  if (!live && ids.length > 1) live = await givesOneAway(ids[1]);
  return { live, at: Date.now() };
}

const cachedCheck = unstable_cache(checkCart, ["bogo-live-v2"], {
  revalidate: CHECK_EVERY_SECONDS,
});

/** False when it cannot be checked. */
export async function isBogoLive() {
  try {
    const saved = await cachedCheck();
    // A failed refresh keeps the last answer; do not lean on it for long.
    if (Date.now() - saved.at < TOO_OLD_MS) return saved.live;
    return (await checkCart()).live;
  } catch (error) {
    console.error("BOGO check failed:", error?.message);
    return false;
  }
}
