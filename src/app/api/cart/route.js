import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { storeApi } from "@/lib/wp/store-api";
import { normalizeCart, EMPTY_CART } from "@/lib/wp/cart";
import { chooseTestGift, ladderTestOn, withTestLadder } from "@/lib/wp/gift-ladder-test";
import {
  AUTH_COOKIE,
  TOKEN_COOKIE,
  cartOwnerMatches,
  setCartToken,
} from "@/lib/wp/session";
import { sameOrigin, forbidden } from "@/lib/wp/same-origin";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";

/*
 * The cart proxy. The browser talks only to this route; the WooCommerce
 * Cart-Token lives in an httpOnly cookie and is exchanged server to server.
 *
 *   GET  /api/cart                       -> { cart }
 *   POST /api/cart { action: "add", id, quantity }
 *                  { action: "update", key, quantity }
 *                  { action: "remove", key }
 *                  { action: "apply-coupon" | "remove-coupon", code }
 *                  { action: "kit", op: "add" | "replace" | "remove", kit, size, items }
 *                  { action: "gift", tier, id }   (id 0 takes the gift out)
 *                  { action: "clear" }
 *
 * Writes are sent once and never replayed: a lost answer does not prove
 * WooCommerce refused the change.
 */

const noStore = { "Cache-Control": "private, no-store" };

async function heldToken() {
  const jar = await cookies();
  const auth = jar.get(AUTH_COOKIE)?.value || null;
  return {
    auth,
    token: cartOwnerMatches(jar, auth) ? jar.get(TOKEN_COOKIE)?.value || null : null,
  };
}

async function reply(cart, token, auth, status = 200) {
  const response = NextResponse.json(
    { cart: ladderTestOn ? await withTestLadder(cart) : cart },
    { status, headers: noStore },
  );
  if (token) setCartToken(response, token, auth);
  return response;
}

function refusal(message, status, token, auth, cart) {
  const response = NextResponse.json(
    { error: message, ...(cart ? { cart } : {}) },
    { status, headers: noStore },
  );
  if (token) setCartToken(response, token, auth);
  return response;
}

/*
 * After something is taken out, WooCommerce can still list its buy-one-get-one
 * free match in that one answer; the next read has it right. More of a product
 * free than paid for is the sign, so only then is the cart read again.
 */
async function settled(result) {
  const cart = normalizeCart(result.data);
  const balance = {};
  for (const item of cart.items) {
    if (item.gift) continue;
    balance[item.id] = (balance[item.id] || 0) + (item.free ? -item.quantity : item.quantity);
  }
  const paysForSomething = cart.items.some((item) => !item.free);
  const leftover =
    Object.values(balance).some((units) => units < 0) ||
    (cart.items.length > 0 && !paysForSomething);
  if (!leftover) return { cart, token: result.token };
  try {
    const fresh = await storeApi("/cart", { token: result.token, retry: false });
    return { cart: normalizeCart(fresh.data), token: fresh.token };
  } catch {
    return { cart, token: result.token };
  }
}

/* WooCommerce's own refusal text, cleaned of HTML, for 4xx answers only. */
function customerMessage(error, fallback) {
  const raw = String(error?.upstreamMessage || "")
    .replace(/<[^>]+>/g, "")
    .replace(/&[#a-z0-9]+;/gi, " ")
    .trim();
  return raw && raw.length < 240 ? raw : fallback;
}

export async function GET() {
  const { token, auth } = await heldToken();

  // No cart yet: say so without minting a WooCommerce session for every visitor.
  if (!token) {
    return NextResponse.json({ cart: { ...EMPTY_CART } }, { headers: noStore });
  }

  try {
    const { data, token: next } = await storeApi("/cart", { token, retry: false });
    return reply(normalizeCart(data), next, auth);
  } catch (error) {
    if (error.status === 401 || error.status === 403) {
      // The token expired or was revoked: the basket is gone with it.
      const response = NextResponse.json({ cart: { ...EMPTY_CART } }, { headers: noStore });
      setCartToken(response, null, auth);
      return response;
    }
    return NextResponse.json(
      { error: "Your cart is temporarily unavailable.", cart: null },
      { status: 503, headers: noStore },
    );
  }
}

export async function POST(request) {
  const limit = rateLimit(`cart-write:${clientKey(request)}`, { max: 40, windowMs: 60_000 });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);
  if (!sameOrigin(request)) return forbidden();

  let payload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const { action } = payload || {};
  let { token, auth } = await heldToken();

  try {
    if (action === "clear") {
      if (!token) return reply({ ...EMPTY_CART }, null, auth);
      const { data, token: next } = await storeApi("/cart/items", {
        method: "DELETE",
        token,
      });
      // DELETE /cart/items answers with the (now empty) item list.
      void data;
      const fresh = await storeApi("/cart", { token: next, retry: false });
      return reply(normalizeCart(fresh.data), fresh.token, auth);
    }

    if (action === "add") {
      const id = Number(payload.id);
      const quantity = Math.max(1, Math.min(999, Math.floor(Number(payload.quantity) || 1)));
      if (!Number.isSafeInteger(id) || id <= 0) {
        return NextResponse.json({ error: "Unknown product." }, { status: 400 });
      }

      // The first add mints the WooCommerce session and its Cart-Token.
      if (!token) {
        const started = await storeApi("/cart", { retry: false });
        token = started.token;
      }

      const result = await storeApi("/cart/add-item", {
        method: "POST",
        body: { id, quantity },
        token,
      });
      return reply(normalizeCart(result.data), result.token, auth);
    }

    if (action === "kit") {
      const op = String(payload.op || "");
      if (!["add", "replace", "remove"].includes(op)) {
        return NextResponse.json({ error: "Unknown kit action." }, { status: 400 });
      }
      if (!token) {
        if (op !== "add") return refusal("Your cart has expired.", 409, null, auth, { ...EMPTY_CART });
        const started = await storeApi("/cart", { retry: false });
        token = started.token;
      }
      const data = { action: op, kit: String(payload.kit || "").slice(0, 40) };
      if (op !== "remove") {
        data.size = Math.floor(Number(payload.size) || 0);
        data.items = (Array.isArray(payload.items) ? payload.items : [])
          .slice(0, 20)
          .map((item) => ({
            id: Math.floor(Number(item?.id) || 0),
            quantity: Math.floor(Number(item?.quantity) || 0),
          }));
      }
      try {
        const result = await storeApi("/cart/extensions", {
          method: "POST",
          body: { namespace: "voltera-kit", data },
          token,
        });
        const after = await settled(result);
        return reply(after.cart, after.token, auth);
      } catch (error) {
        // No kit offers for this shopper (or no plugin): the kit is added as
        // ordinary items instead. Never to be mistaken for an expired cart.
        const unavailable =
          (error.code === "voltera_kit_refused" && error.status === 403) ||
          error.code === "woocommerce_rest_cart_extensions_error";
        if (!unavailable) {
          if (error.code !== "voltera_kit_refused") throw error;
          return refusal(
            customerMessage(error, "That kit could not be saved."),
            400,
            error.token || token,
            auth,
          );
        }
        const response = NextResponse.json(
          { error: "Kits are not available yet.", code: "kits_unavailable" },
          { status: 400, headers: noStore },
        );
        setCartToken(response, error.token || token, auth);
        return response;
      }
    }

    if (action === "gift") {
      if (!token) return refusal("Your cart has expired.", 409, null, auth, { ...EMPTY_CART });
      const data = {
        tier: Math.floor(Number(payload.tier) || 0),
        id: Math.floor(Number(payload.id) || 0),
      };
      if (ladderTestOn) {
        const current = await storeApi("/cart", { token, retry: false });
        const { cart, choices, error } = await chooseTestGift(normalizeCart(current.data), data);
        if (error) return refusal(error, 400, current.token, auth);
        const response = NextResponse.json({ cart }, { headers: noStore });
        setCartToken(response, current.token, auth);
        response.cookies.set("gift_ladder_test", JSON.stringify(choices), { httpOnly: true, path: "/" });
        return response;
      }
      const result = await storeApi("/cart/extensions", {
        method: "POST",
        body: { namespace: "voltera-gift-ladder", data },
        token,
      }).catch((error) => {
        // Not for this shopper: never to be mistaken for an expired cart.
        if (error.code === "voltera_gift_refused" && error.status === 403) error.status = 400;
        throw error;
      });
      const after = await settled(result);
      return reply(after.cart, after.token, auth);
    }

    if (action === "update" || action === "remove") {
      if (!token) return refusal("Your cart has expired.", 409, null, auth, { ...EMPTY_CART });
      const key = String(payload.key || "");
      if (!key) return NextResponse.json({ error: "Unknown item." }, { status: 400 });

      if (action === "update") {
        const quantity = Math.floor(Number(payload.quantity));
        if (!(quantity >= 1)) {
          return NextResponse.json({ error: "Invalid quantity." }, { status: 400 });
        }
        const result = await storeApi("/cart/update-item", {
          method: "POST",
          body: { key, quantity },
          token,
        });
        const after = await settled(result);
        return reply(after.cart, after.token, auth);
      }

      try {
        const result = await storeApi("/cart/remove-item", {
          method: "POST",
          body: { key },
          token,
        });
        const after = await settled(result);
        return reply(after.cart, after.token, auth);
      } catch (error) {
        // A double tap removes the line twice; answer with the cart as it is.
        if (error.status === 409 || error.code === "woocommerce_rest_cart_invalid_key") {
          const current = await storeApi("/cart", { token, retry: false });
          return reply(normalizeCart(current.data), current.token, auth);
        }
        throw error;
      }
    }

    if (action === "apply-coupon" || action === "remove-coupon") {
      const code = String(payload.code || "").trim().slice(0, 60);
      if (!code) return NextResponse.json({ error: "Enter a code." }, { status: 400 });
      if (!token) return refusal("Add something to your cart first.", 409, null, auth);

      const path = action === "apply-coupon" ? "/cart/apply-coupon" : "/cart/remove-coupon";
      try {
        const result = await storeApi(path, { method: "POST", body: { code }, token });
        return reply(normalizeCart(result.data), result.token, auth);
      } catch (error) {
        if (error.status >= 400 && error.status < 500 && ![401, 403, 429].includes(error.status)) {
          return refusal(
            customerMessage(
              error,
              action === "apply-coupon"
                ? `The code "${code}" could not be applied.`
                : "That code could not be removed.",
            ),
            400,
            error.token || token,
            auth,
          );
        }
        throw error;
      }
    }

    return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
  } catch (error) {
    if (error.status === 401 || error.status === 403) {
      const response = refusal("Your cart session expired. Please try again.", 409, null, auth, {
        ...EMPTY_CART,
      });
      setCartToken(response, null, auth);
      return response;
    }
    if (error.status >= 400 && error.status < 500) {
      return refusal(
        customerMessage(error, "That change could not be made to your cart."),
        400,
        error.token || token,
        auth,
      );
    }
    return refusal(
      "The store did not answer. Your cart was not changed — please try again.",
      503,
      token,
      auth,
    );
  }
}
