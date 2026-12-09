import { NextResponse } from "next/server";
import {
  AUTH_STATE_COOKIE,
  authStateCookieOptions,
  authReturnTarget,
  newAuthState,
  validAuthCode,
} from "@/lib/wp/auth-return";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";

/*
 * A sign-in that happened on the WordPress side (e.g. at checkout) comes back
 * here first. This sets browser-bound state before WordPress issues the auth
 * code, so a transferred link cannot sign a different browser in.
 */
export function GET(request) {
  const limit = rateLimit(`auth-begin:${clientKey(request)}`, { max: 20, windowMs: 60_000 });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);

  const url = new URL(request.url);
  const intent = url.searchParams.get("intent");
  if (!validAuthCode(intent)) {
    return NextResponse.json({ error: "Invalid authentication return." }, { status: 400 });
  }

  const state = newAuthState();
  try {
    const res = NextResponse.redirect(authReturnTarget(intent, state, url.origin), 302);
    res.cookies.set(AUTH_STATE_COOKIE, state, authStateCookieOptions);
    res.headers.set("Cache-Control", "private, no-store");
    res.headers.set("Referrer-Policy", "no-referrer");
    return res;
  } catch {
    return NextResponse.json({ error: "Authentication return is unavailable." }, { status: 503 });
  }
}
