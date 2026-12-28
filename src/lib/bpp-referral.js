/**
 * Best Peptides Prices referrals on a headless storefront.
 *
 * Copy this file into the storefront. It has no dependencies, makes no request
 * and reads nothing about the shopper. It keeps one first-party cookie,
 * "bpp_ref" = "1.<click id, or ->.<unix time>", the format that the WordPress
 * plugin "Best Peptides Prices Connector" reads (includes/class-bpp-referral.php).
 *
 * How the cookie reaches the order:
 *  A. Storefront and WordPress share a domain (www.shop.com, shop.com): pass
 *     `domain: "shop.com"` to rememberReferral. The browser does the rest.
 *  B. Another domain: also call carryReferral on the address of the checkout.
 *  C. The storefront's server places the order itself: send referralHeaders.
 */

export const BPP_COOKIE = "bpp_ref";
export const BPP_TAG = "bestpeptidesprices";
const DAY = 86_400;
const CLICK = /^[A-Za-z0-9-]{8,64}$/;
const VALUE = /^1\.(-|[A-Za-z0-9-]{8,64})\.(\d{10})$/;

/** @returns {{ click: string, time: number } | null} */
export function decodeReferral(value, { days = 30, now = Date.now() } = {}) {
  const m = VALUE.exec(value || "");
  if (!m) return null;
  const time = Number(m[2]);
  const seconds = Math.floor(now / 1000);
  if (time > seconds + 300 || seconds - time > days * DAY) return null;
  return { click: m[1] === "-" ? "" : m[1], time };
}

/** Is this our tag? Then it is no code of the store's own affiliate program. */
export const isOurTag = (ref, tag = BPP_TAG) => ref === tag;

/**
 * The new cookie value for a page address, or null when nothing changes.
 * `anonymous` (Global Privacy Control, consent refused) leaves the click id out.
 */
export function referralUpdate({ url, cookieValue = "", param = "ref", tag = BPP_TAG, days = 30, anonymous = false, now = Date.now() }) {
  const held = decodeReferral(cookieValue, { days, now });
  // Refused since: the referral stays, its id goes.
  const without = anonymous && held?.click ? `1.-.${held.time}` : null;
  const ref = (url.searchParams.get(param) || "").trim();
  const given = (url.searchParams.get("pp_click") || "").trim();
  // A click id beside somebody else's tag is theirs: other price sites use the same name.
  if (ref !== tag && (ref || !CLICK.test(given))) return without;
  const click = !anonymous && CLICK.test(given) ? given : "";
  if (held && (held.click === click || !click)) return without;
  return `1.${click || "-"}.${Math.floor(now / 1000)}`;
}

/**
 * For Next.js middleware (or proxy): sets the cookie on the response when the
 * page was opened from one of our links. Never throws.
 * @param {{ domain?: string, param?: string, tag?: string, days?: number, anonymous?: boolean }} [options]
 */
export function rememberReferral(request, response, options = {}) {
  try {
    const { domain, days = 30, ...rest } = options;
    const value = referralUpdate({ url: request.nextUrl, cookieValue: request.cookies.get(BPP_COOKIE)?.value, days, ...rest });
    if (!value) return;
    response.cookies.set(BPP_COOKIE, value, {
      httpOnly: true,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
      path: "/",
      maxAge: days * DAY,
      ...(domain ? { domain } : {}),
    });
  } catch {
    // A referral is never worth a broken page.
  }
}

/** Case B: puts the referral on the address of a checkout on another domain. */
export function carryReferral(target, cookieValue, options) {
  if (decodeReferral(cookieValue, options)) target.searchParams.set(BPP_COOKIE, cookieValue);
  return target;
}

/** Case C: headers for the request that creates the order in WooCommerce. */
export const referralHeaders = (cookieValue, options) => (decodeReferral(cookieValue, options) ? { "X-BPP-Ref": cookieValue } : {});
