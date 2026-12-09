import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { bridgeApi } from "@/lib/wp/store-api";
import {
  CHECKOUT_STATE_COOKIE,
  clearedCheckoutStateCookie,
  validCheckoutCode,
  validCheckoutState,
} from "@/lib/wp/checkout-handoff";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";

/*
 * Second hop of the checkout handoff. WordPress sends the browser here with an
 * `intent`; this route presents it together with the state cookie that only
 * this browser holds, and WordPress answers with the final checkout URL.
 */

function finish(response) {
  response.cookies.set(CHECKOUT_STATE_COOKIE, "", clearedCheckoutStateCookie);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

function refused(origin, reason = "blocked") {
  const target = new URL("/cart", origin);
  target.searchParams.set("nvm-handoff", reason);
  return finish(NextResponse.redirect(target, 302));
}

export async function GET(request) {
  const limit = rateLimit(`checkout-confirm:${clientKey(request)}`, { max: 15, windowMs: 60_000 });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);

  const requestUrl = new URL(request.url);
  const intent = requestUrl.searchParams.get("intent");
  const jar = await cookies();
  const state = jar.get(CHECKOUT_STATE_COOKIE)?.value;

  if (!validCheckoutCode(intent) || !validCheckoutState(state)) {
    return refused(requestUrl.origin);
  }

  try {
    const confirmed = await bridgeApi("/confirm-handoff", { intent, state });
    const target = new URL(confirmed.checkout_url);
    const configured = new URL(process.env.WOOCOMMERCE_URL);
    if (
      target.origin !== configured.origin ||
      target.searchParams.get("nvm-cart-handoff") !== "1" ||
      target.searchParams.get("phase") !== "final"
    ) {
      return refused(requestUrl.origin);
    }
    // Carry the affiliate referral (see src/middleware.js) to WordPress, where
    // AffiliateWP can record it. WordPress ignores it until it is configured to.
    const ref = jar.get("affwp_ref")?.value;
    if (ref && /^[A-Za-z0-9_-]{1,60}$/.test(ref)) target.searchParams.set("ref", ref);
    return finish(NextResponse.redirect(target, 302));
  } catch {
    return refused(requestUrl.origin, "expired");
  }
}
