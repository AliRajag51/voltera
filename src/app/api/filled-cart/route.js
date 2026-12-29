import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { storeApi } from "@/lib/wp/store-api";
import { normalizeCart } from "@/lib/wp/cart";
import { missingItems, readFilledCart } from "@/lib/filled-cart";
import { AUTH_COOKIE, TOKEN_COOKIE, cartOwnerMatches, setCartToken } from "@/lib/wp/session";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";

/*
 * An order chosen on Best Peptides Prices (src/lib/filled-cart.js). Puts the
 * items and the coupon in the shopper's own cart, then opens /checkout, which
 * asks a guest to sign in first and keeps the cart. When an item or the code is
 * refused the shopper sees the cart instead, never a checkout with another
 * price than the one they came for.
 */

export async function GET(request) {
  const limit = rateLimit(`filled-cart:${clientKey(request)}`, { max: 10, windowMs: 60_000 });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);

  const url = new URL(request.url);
  const { items, complete, coupon } = readFilledCart(url.searchParams);
  if (!items.length) return NextResponse.redirect(new URL("/shop", url.origin), 302);

  const jar = await cookies();
  const auth = jar.get(AUTH_COOKIE)?.value || null;
  let token = cartOwnerMatches(jar, auth) ? jar.get(TOKEN_COOKIE)?.value || null : null;
  let asChosen = complete;

  try {
    let cart;
    try {
      cart = await storeApi("/cart", { token, retry: false });
    } catch (error) {
      // An expired cart is replaced by a new one.
      if (!token || (error.status !== 401 && error.status !== 403)) throw error;
      cart = await storeApi("/cart", { retry: false });
    }
    token = cart.token;

    // One after the other: each answer carries the cart the next one builds on.
    for (const { id, quantity } of missingItems(items, normalizeCart(cart.data).items)) {
      try {
        ({ token } = await storeApi("/cart/add-item", { method: "POST", body: { id, quantity }, token }));
      } catch (error) {
        asChosen = false;
        token = error.token || token;
      }
    }

    const held = (cart.data?.coupons || []).some((c) => String(c.code).toLowerCase() === coupon?.toLowerCase());
    if (coupon && !held) {
      try {
        ({ token } = await storeApi("/cart/apply-coupon", { method: "POST", body: { code: coupon }, token }));
      } catch (error) {
        asChosen = false;
        token = error.token || token;
      }
    }
  } catch {
    asChosen = false;
  }

  const response = NextResponse.redirect(new URL(asChosen ? "/checkout" : "/cart", url.origin), 302);
  if (token) setCartToken(response, token, auth);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
