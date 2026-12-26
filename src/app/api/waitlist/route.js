import { cookies } from "next/headers";
import { bridgeApi, WP_URL } from "@/lib/wp/store-api";
import { AUTH_COOKIE } from "@/lib/wp/session";
import { sameOrigin, forbidden } from "@/lib/wp/same-origin";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";
import { serverHeader } from "@/lib/wp/server-header";

/*
 * Waitlist for sold-out products ("notify me when it's back").
 *
 *   GET  /api/waitlist                      -> { productIds: [...] } the signed-in shopper waits for
 *   POST /api/waitlist { productId, email? } -> { status: "joined" | "already_joined" }
 *
 * Sign-ups go to WooCommerce's own Back in Stock Notifications through the
 * Voltera Commerce plugin (integrations/wordpress/voltera-commerce/modules/
 * waitlist.php), server to server with the bridge key. WooCommerce keeps one
 * list per product or strength and emails it when the product is back in stock.
 * A signed-in shopper joins with their account email; a guest gives an email.
 */

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

const MESSAGES = {
  invalid_email: "Please enter a valid email address.",
  in_stock: "Good news, this is back in stock. Refresh the page to order.",
  rate_limited: "Please wait a minute and try again.",
  invalid_product: "This product can't take waitlist sign-ups.",
};

export async function GET() {
  const auth = (await cookies()).get(AUTH_COOKIE)?.value;
  if (!auth) return json({ productIds: [] });
  try {
    const data = await bridgeApi("/voltera-waitlist/status", { auth }, 8_000);
    return json({ productIds: (data?.product_ids || []).map(String) });
  } catch {
    return json({ productIds: [] });
  }
}

export async function POST(request) {
  const limit = rateLimit(`waitlist:${clientKey(request)}`, { max: 8, windowMs: 60_000 });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);
  if (!sameOrigin(request)) return forbidden();

  const body = await request.json().catch(() => ({}));
  const productId = Number.parseInt(String(body?.productId ?? ""), 10);
  const email = typeof body?.email === "string" ? body.email.trim().slice(0, 190) : "";
  if (!Number.isFinite(productId) || productId <= 0) return json({ error: MESSAGES.invalid_product }, 400);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: MESSAGES.invalid_email }, 400);

  const auth = (await cookies()).get(AUTH_COOKIE)?.value || "";
  if (!auth && !email) return json({ error: MESSAGES.invalid_email }, 400);

  // Called directly (not bridgeApi) so WordPress's reason ("in_stock", ...) is kept.
  try {
    const res = await fetch(`${WP_URL}/wp-json/nvm/v1/voltera-waitlist/join`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-NVM-Bridge-Key": process.env.NVM_BRIDGE_KEY || "",
        ...serverHeader(),
        "User-Agent": "VolteraStorefront/1.0 (+https://volterasciences.com)",
      },
      body: JSON.stringify({ product_id: productId, email, auth }),
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return json({ status: data?.status === "already_joined" ? "already_joined" : "joined" });
    const status = typeof data?.status === "string" ? data.status : "";
    return json({ error: MESSAGES[status] || "Something went wrong. Please try again." }, res.status >= 400 && res.status < 500 ? res.status : 502);
  } catch {
    return json({ error: "Something went wrong. Please try again." }, 502);
  }
}

/** Leave a product's waitlist: DELETE /api/waitlist { productId, email? } */
export async function DELETE(request) {
  const limit = rateLimit(`waitlist:${clientKey(request)}`, { max: 8, windowMs: 60_000 });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);
  if (!sameOrigin(request)) return forbidden();

  const body = await request.json().catch(() => ({}));
  const productId = Number.parseInt(String(body?.productId ?? ""), 10);
  const email = typeof body?.email === "string" ? body.email.trim().slice(0, 190) : "";
  const auth = (await cookies()).get(AUTH_COOKIE)?.value || "";
  if (!Number.isFinite(productId) || productId <= 0 || (!auth && !email)) {
    return json({ error: "Something went wrong. Please try again." }, 400);
  }
  try {
    await bridgeApi("/voltera-waitlist/leave", { product_id: productId, email, auth }, 12_000);
    return json({ status: "left" });
  } catch {
    return json({ error: "Something went wrong. Please try again." }, 502);
  }
}
