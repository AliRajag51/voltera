import { NextResponse } from "next/server";

/*
 * Affiliate attribution (AffiliateWP on volterasciences.com).
 *
 * An affiliate link lands here as ?ref=<id or slug>. AffiliateWP can only see
 * it on the WordPress domain, so remember it in a first-party cookie for the
 * same 30 days AffiliateWP uses, and let the checkout handoff carry it to
 * WooCommerce. First referrer wins, as in AffiliateWP ("credit last" is off).
 *
 * This only reads the URL and sets a cookie; it never blocks or rewrites a
 * request.
 */

export const AFFILIATE_COOKIE = "affwp_ref";
const THIRTY_DAYS = 60 * 60 * 24 * 30;

export function middleware(request) {
  const ref = request.nextUrl.searchParams.get("ref");
  if (!ref) return NextResponse.next();

  const value = ref.trim().slice(0, 60);
  if (!/^[A-Za-z0-9_-]+$/.test(value)) return NextResponse.next();
  if (request.cookies.get(AFFILIATE_COOKIE)?.value) return NextResponse.next();

  const response = NextResponse.next();
  response.cookies.set(AFFILIATE_COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: THIRTY_DAYS,
  });
  return response;
}

export const config = {
  // Pages only: skip assets, images and API routes.
  matcher: ["/((?!api/|_next/|.*\\.[a-zA-Z0-9]+$).*)"],
};
