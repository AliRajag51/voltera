import { NextResponse } from "next/server";
import { isOurTag, rememberReferral } from "@/lib/bpp-referral";
import { filledCartTarget } from "@/lib/filled-cart";
import {
  ATTRIBUTION_COOKIE,
  ATTRIBUTION_MAX_AGE,
  CONSENT_COOKIE,
  attributionCookieDomain,
  attributionUpdate,
  trackingRefused,
} from "@/lib/attribution";
import { PASS_COOKIE, prismGateOn, validPass } from "@/lib/prism-pass";

/*
 * Request-level rules, mirroring what volterasciences.com does today.
 *
 * 1. Affiliate attribution (AffiliateWP). An affiliate link lands here as
 *    ?ref=<id or slug> or /ref/<id or slug>. Remember it in a first-party cookie for the same 30
 *    days AffiliateWP uses; the checkout handoff carries it to WordPress.
 *    First referrer wins, as in AffiliateWP ("credit last" is off).
 *
 * 2. Shop access gate (WordPress "Full Shop Access Gate"). A signed-out
 *    visitor opening the shop, a product, the cart, checkout or the COA library
 *    is sent to "/?catalog=locked&return_to=<page>", where the members popup
 *    asks them to sign in or register. This checks only that a session cookie
 *    exists; WordPress validates the session itself on every account action.
 *
 * 2b. PRISM (src/lib/prism-pass.js), when PRISM_GATE is on: a signed-in visitor
 *    to those same pages also needs PRISM's admission, given on WordPress.
 *
 * 3. Campaign attribution (src/lib/attribution.js). A page load that arrives
 *    with campaign tags, a click ID or an outside referrer updates one
 *    first-party cookie, shared with the WordPress checkout, so orders keep
 *    their real source. Direct and internal visits change nothing; Global
 *    Privacy Control removes it.
 *
 * 4. Best Peptides Prices (src/lib/bpp-referral.js). Its links carry
 *    ?ref=bestpeptidesprices&pp_click=<id>. They have a cookie of their own,
 *    read by its WordPress plugin at checkout, and never touch the AffiliateWP
 *    cookie: that would keep a later partner of the store from being credited.
 *    A link that brings a whole order goes on to /api/filled-cart.
 */

export const AFFILIATE_COOKIE = "affwp_ref";
const THIRTY_DAYS = 60 * 60 * 24 * 30;

const PROTECTED = [/^\/shop(\/|$)/, /^\/products\//, /^\/cart(\/|$)/, /^\/checkout(\/|$)/, /^\/coa(\/|$)/];

// AffiliateWP "pretty" links: /ref/<affiliate>, or <any page>/ref/<affiliate>,
// optionally followed by /<campaign>.
const REF_PATH = /^(.*?)\/ref\/([^/]+)(?:\/[^/]+)?\/?$/;

function isProtected(pathname) {
  return PROTECTED.some((pattern) => pattern.test(pathname));
}

export async function middleware(request) {
  const { pathname, search, searchParams } = request.nextUrl;
  const signedIn = Boolean(request.cookies.get("wp_auth")?.value);

  // Turn a pretty link into the ?ref= form, which the rules below handle.
  const pretty = pathname.match(REF_PATH);
  if (pretty) {
    const target = new URL((pretty[1] || "/").replace(/^\/{2,}/, "/"), request.url);
    target.search = search;
    target.searchParams.set("ref", pretty[2]);
    return NextResponse.redirect(target, 302);
  }

  let response;
  const filledCart = filledCartTarget(request.nextUrl);

  if (filledCart) {
    response = NextResponse.redirect(filledCart, 302);
    response.headers.set("Cache-Control", "private, no-store");
  } else if (!signedIn && isProtected(pathname)) {
    const gate = new URL("/", request.url);
    gate.searchParams.set("catalog", "locked");
    gate.searchParams.set("return_to", pathname + search);
    // Keep ad and campaign tags on the page GA4 and the pixels see first, or a
    // paid visit to a product lands as "direct" / "(not set)".
    for (const [key, value] of searchParams) {
      if (/^(utm_[a-z_]+|gclid|gbraid|wbraid|fbclid|msclkid|ttclid)$/i.test(key)) {
        gate.searchParams.set(key, value);
      }
    }
    response = NextResponse.redirect(gate, 302);
  } else if (isProtected(pathname) && (await needsPrism(request))) {
    // A page load goes to PRISM. A background load by the router cannot follow a
    // redirect to WordPress, so it is refused and the router loads the page itself.
    const dest = request.headers.get("sec-fetch-dest");
    if (dest && dest !== "document") return new NextResponse(null, { status: 403, headers: { "Cache-Control": "no-store" } });
    const start = new URL("/api/prism/start", request.url);
    start.searchParams.set("to", pathname + search);
    response = NextResponse.redirect(start, 302);
    response.headers.set("Cache-Control", "private, no-store");
  } else {
    response = NextResponse.next();
  }

  // The popup URL is temporary; keep it out of search results.
  if (pathname === "/" && searchParams.get("catalog") === "locked") {
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive, nosnippet");
  }

  const ref = searchParams.get("ref")?.trim().slice(0, 60);
  if (ref && !isOurTag(ref) && /^[A-Za-z0-9_-]+$/.test(ref) && !request.cookies.get(AFFILIATE_COOKIE)?.value) {
    response.cookies.set(AFFILIATE_COOKIE, ref, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: THIRTY_DAYS,
    });
  }

  rememberSource(request, response);
  rememberReferral(request, response, {
    domain: attributionCookieDomain(request.nextUrl.hostname),
    anonymous: trackingRefused(request.headers, request.cookies.get(CONSENT_COOKIE)?.value || ""),
  });

  return response;
}

async function needsPrism(request) {
  if (!prismGateOn()) return false;
  return !(await validPass(process.env.NVM_BRIDGE_KEY, request.cookies.get(PASS_COOKIE)?.value));
}

/* Never lets attribution get in the way of the page. */
function rememberSource(request, response) {
  try {
    const update = attributionUpdate({
      url: request.nextUrl,
      headers: request.headers,
      cookieValue: request.cookies.get(ATTRIBUTION_COOKIE)?.value || "",
      consentValue: request.cookies.get(CONSENT_COOKIE)?.value || "",
    });
    if (!update) return;
    const options = {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      domain: attributionCookieDomain(request.nextUrl.hostname),
    };
    if (update.clear) {
      response.cookies.set(ATTRIBUTION_COOKIE, "", { ...options, maxAge: 0 });
    } else {
      response.cookies.set(ATTRIBUTION_COOKIE, update.set, { ...options, maxAge: ATTRIBUTION_MAX_AGE });
    }
  } catch {
    // Attribution only.
  }
}

export const config = {
  // Pages only: skip assets, images and API routes.
  matcher: ["/((?!api/|_next/|.*\\.[a-zA-Z0-9]+$).*)"],
};
