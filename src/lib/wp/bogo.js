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
 * Asked at most once every ten minutes, and only when the shop or sales page is viewed.
 */

const CHECK_EVERY_SECONDS = 600;

/** Bac Water and other supplies are never part of the BOGO. */
export const isBogoProduct = (product) => product.form !== "supplies";

async function checkCart() {
  const catalog = await getCatalog();
  const product = catalog.find(
    (item) =>
      isBogoProduct(item) &&
      !item.membersOnly &&
      item.variants.length === 1 &&
      item.variants[0].available &&
      item.variants[0].price > 0,
  );
  if (!product) return false;
  const id = product.variants[0].wooId;

  const { token } = await storeApi("/cart", { retry: false });
  const { data } = await storeApi("/cart/add-item", {
    method: "POST",
    body: { id, quantity: 2 },
    token,
  });

  // Either a line of this product is free, or its units cost half on average.
  return (data?.items || [])
    .filter((item) => item.id === id)
    .some((item) => {
      const full = Number(item.prices?.regular_price) * Number(item.quantity);
      const pays = Number(item.totals?.line_total);
      return full > 0 && Number.isFinite(pays) && pays <= full * 0.55;
    });
}

const cachedCheck = unstable_cache(checkCart, ["bogo-live"], {
  revalidate: CHECK_EVERY_SECONDS,
});

/** False when it cannot be checked; a failed check is not remembered. */
export async function isBogoLive() {
  try {
    return await cachedCheck();
  } catch {
    return false;
  }
}
