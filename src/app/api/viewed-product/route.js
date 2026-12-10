import { after, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { AUTH_COOKIE } from "@/lib/wp/session";
import { bridgeApi } from "@/lib/wp/store-api";
import { sameOrigin, forbidden } from "@/lib/wp/same-origin";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";

/*
 * A signed-in customer opened a product. WordPress passes it to Retainful, as
 * it does for its own product pages. It is told after the answer is sent, so
 * nothing on the page ever waits for it.
 */
export async function POST(request) {
  if (!sameOrigin(request)) return forbidden();
  const limit = rateLimit(`viewed:${clientKey(request)}`, { max: 30, windowMs: 60_000 });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);

  const auth = (await cookies()).get(AUTH_COOKIE)?.value;
  const body = await request.json().catch(() => ({}));
  const productId = Number(body?.product_id);

  if (auth && Number.isInteger(productId) && productId > 0) {
    after(() =>
      bridgeApi("/retainful/product-view", { auth, product_id: productId }).catch(() => {}),
    );
  }

  return new NextResponse(null, { status: 204 });
}
