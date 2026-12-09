import { NextResponse } from "next/server";

/*
 * Request-level rules, mirroring what volterasciences.com does today.
 *
 * 1. Affiliate attribution (AffiliateWP). An affiliate link lands here as
 *    ?ref=<id or slug>. Remember it in a first-party cookie for the same 30
 *    days AffiliateWP uses; the checkout handoff carries it to WordPress.
 *    First referrer wins, as in AffiliateWP ("credit last" is off).
 *
 * 2. Shop access gate (WordPress "Full Shop Access Gate"). A signed-out
 *    visitor opening the shop, a product, the cart, checkout or the COA library
 *    is sent to "/?catalog=locked&return_to=<page>", where the members popup
 *    asks them to sign in or register. This checks only that a session cookie
 *    exists; WordPress validates the session itself on every account action.
 */

export const AFFILIATE_COOKIE = "affwp_ref";
const THIRTY_DAYS = 60 * 60 * 24 * 30;

const PROTECTED = [/^\/shop(\/|$)/, /^\/products\//, /^\/cart(\/|$)/, /^\/checkout(\/|$)/, /^\/coa(\/|$)/];

function isProtected(pathname) {
  return PROTECTED.some((pattern) => pattern.test(pathname));
}

export function middleware(request) {
  const { pathname, search, searchParams } = request.nextUrl;
  const signedIn = Boolean(request.cookies.get("wp_auth")?.value);

  let response;

  if (!signedIn && isProtected(pathname)) {
    const gate = new URL("/", request.url);
    gate.searchParams.set("catalog", "locked");
    gate.searchParams.set("return_to", pathname + search);
    response = NextResponse.redirect(gate, 302);
  } else {
    response = NextResponse.next();
  }

  // The popup URL is temporary; keep it out of search results.
  if (pathname === "/" && searchParams.get("catalog") === "locked") {
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive, nosnippet");
  }

  const ref = searchParams.get("ref")?.trim().slice(0, 60);
  if (ref && /^[A-Za-z0-9_-]+$/.test(ref) && !request.cookies.get(AFFILIATE_COOKIE)?.value) {
    response.cookies.set(AFFILIATE_COOKIE, ref, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: THIRTY_DAYS,
    });
  }

  return response;
}

export const config = {
  // Pages only: skip assets, images and API routes.
  matcher: ["/((?!api/|_next/|.*\\.[a-zA-Z0-9]+$).*)"],
};
