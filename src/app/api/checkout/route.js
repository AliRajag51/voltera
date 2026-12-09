import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { bridgeApi } from "@/lib/wp/store-api";
import {
  AUTH_COOKIE,
  TOKEN_COOKIE,
  CART_REVISION_COOKIE,
  cartBinding,
  cartOwnerMatches,
  clearCartCookies,
  clearSessionCookies,
  setCartToken,
} from "@/lib/wp/session";
import {
  CHECKOUT_STATE_COOKIE,
  checkoutStateCookieOptions,
  checkoutStateHash,
  newCheckoutState,
  cartReturnBinding,
} from "@/lib/wp/checkout-handoff";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";
import { safePath } from "@/lib/wp/safe-path";

/*
 * Checkout handoff (Nextgen's version 2 protocol).
 *
 * WordPress owns only the native WooCommerce checkout and the thank-you page,
 * so the installed payment gateways run where they expect to. This route trades
 * the visitor's Cart-Token and WordPress session for a single-use code at the
 * NVM Headless Core, then sends the browser to WooCommerce with it. WordPress
 * bounces back once through /api/checkout-confirm, which proves it is the same
 * browser (the state cookie set here), and only then opens checkout.
 *
 * The store requires an account to check out, so a guest is sent to sign in
 * first and returned here afterwards.
 */

const DEAD_CART_CREDENTIAL = new Set(["nvm_invalid_token", "nvm_expired_token"]);

function signIn(origin, error, from) {
  const url = new URL("/account", origin);
  url.searchParams.set("from", from);
  url.searchParams.set("error", error);
  return url;
}

export async function GET(request) {
  const limit = rateLimit(`checkout:${clientKey(request)}`, { max: 15, windowMs: 60_000 });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);

  const requestUrl = new URL(request.url);
  const checkoutPath = requestUrl.pathname === "/checkout" ? "/checkout" : "/api/checkout";
  const returnTo = safePath(requestUrl.searchParams.get("from"), "/cart");

  const jar = await cookies();
  const auth = jar.get(AUTH_COOKIE)?.value || null;
  const token = cartOwnerMatches(jar, auth) ? jar.get(TOKEN_COOKIE)?.value || null : null;
  const revision = jar.get(CART_REVISION_COOKIE)?.value || newCheckoutState();

  if (!auth) {
    return NextResponse.redirect(signIn(requestUrl.origin, "signin_to_checkout", checkoutPath), 302);
  }

  if (!token) {
    return NextResponse.redirect(new URL("/cart", requestUrl.origin), 302);
  }

  const checkoutState = newCheckoutState();
  const payload = {
    frontend_origin: requestUrl.origin,
    cart_token: token,
    auth,
    auth_return_version: 2,
    checkout_handoff_version: 2,
    checkout_state_hash: checkoutStateHash(checkoutState),
    cart_return_version: 2,
    cart_return_binding: cartReturnBinding(cartBinding(token), revision, auth),
  };

  let handoff;
  try {
    handoff = await bridgeApi("/handoff-code", payload);
  } catch (error) {
    if (error.status === 401) {
      // WordPress no longer accepts the session: sign in again, keep the cart.
      const bounce = NextResponse.redirect(
        signIn(requestUrl.origin, "session_expired_at_checkout", checkoutPath),
        302,
      );
      clearSessionCookies(bounce, { clearCart: false });
      return bounce;
    }

    const retry = new URL("/cart", requestUrl.origin);
    const ownerMismatch = error?.code === "nvm_cart_owner_mismatch";
    const deadCredential = !ownerMismatch && DEAD_CART_CREDENTIAL.has(error?.code);
    retry.searchParams.set("error", ownerMismatch || deadCredential ? "cart_review" : "checkout_unavailable");
    const response = NextResponse.redirect(retry, 302);
    return ownerMismatch ? clearCartCookies(response) : response;
  }

  let target;
  try {
    target = new URL(handoff.checkout_url);
    const configured = new URL(process.env.WOOCOMMERCE_URL);
    if (target.origin !== configured.origin) throw new Error("untrusted target");
  } catch {
    const retry = new URL("/cart", requestUrl.origin);
    retry.searchParams.set("error", "checkout_unavailable");
    return NextResponse.redirect(retry, 302);
  }

  if (returnTo) target.searchParams.set("return_to", returnTo);

  const response = NextResponse.redirect(target, 302);
  setCartToken(response, token, auth);
  response.cookies.set(CART_REVISION_COOKIE, revision, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 2,
  });
  response.cookies.set(CHECKOUT_STATE_COOKIE, checkoutState, checkoutStateCookieOptions);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
