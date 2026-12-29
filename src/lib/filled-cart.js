/*
 * Links from Best Peptides Prices that bring a whole order:
 *
 *   /?ref=bestpeptidesprices&pp-add=<product>:<variation>:<quantity>,...&pp-coupon=<code>
 *
 * The middleware sends them to /api/filled-cart, which puts the items and the
 * code in the WooCommerce cart and goes on to /checkout. The variation is 0 for
 * a product without sizes. Ids and quantities only: prices are WooCommerce's.
 *
 * Plain functions only: this runs in the middleware (Edge runtime) and in tests.
 */

import { isOurTag } from "./bpp-referral.js";

export const FILLED_CART_PATH = "/api/filled-cart";
const MAX_LINES = 20;
const MAX_QUANTITY = 99;
const LINE = /^(\d{1,10}):(\d{1,10}):(\d{1,4})$/;
const CODE = /^[A-Za-z0-9_-]{1,60}$/;

/** Where such a link goes, or null for every other address. */
export function filledCartTarget(url) {
  if (url.pathname !== "/" || !url.searchParams.has("pp-add")) return null;
  if (!isOurTag((url.searchParams.get("ref") || "").trim())) return null;
  const target = new URL(FILLED_CART_PATH, url);
  for (const name of ["pp-add", "pp-coupon"]) {
    const value = url.searchParams.get(name);
    if (value) target.searchParams.set(name, value);
  }
  return target;
}

/** @returns {{ items: { id: number, quantity: number }[], complete: boolean, coupon: string | null }} */
export function readFilledCart(params) {
  const wanted = new Map();
  const lines = (params.get("pp-add") || "").split(",").filter(Boolean);
  let complete = lines.length > 0 && lines.length <= MAX_LINES;
  for (const line of lines.slice(0, MAX_LINES)) {
    const m = LINE.exec(line.trim());
    const id = m ? Number(m[2]) || Number(m[1]) : 0;
    const quantity = m ? Math.min(MAX_QUANTITY, Number(m[3])) : 0;
    if (id > 0 && quantity > 0) wanted.set(id, Math.min(MAX_QUANTITY, (wanted.get(id) || 0) + quantity));
    else complete = false;
  }
  const code = (params.get("pp-coupon") || "").trim();
  return {
    items: [...wanted].map(([id, quantity]) => ({ id, quantity })),
    complete,
    coupon: CODE.test(code) ? code : null,
  };
}

/**
 * What still has to be added. Opening the link again, or going back to it,
 * must not double the order; a free match is not something the shopper chose.
 */
export function missingItems(wanted, cartItems) {
  return wanted.flatMap(({ id, quantity }) => {
    const held = cartItems
      .filter((item) => item.id === id && !item.free)
      .reduce((sum, item) => sum + item.quantity, 0);
    return held < quantity ? [{ id, quantity: quantity - held }] : [];
  });
}
