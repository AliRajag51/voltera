import { NextResponse } from "next/server";
import { WP_URL } from "@/lib/wp/store-api";
import { serverHeader } from "@/lib/wp/server-header";

/* WooCommerce's free-shipping threshold, read from its shipping zones by Core. */
export const revalidate = 600;

const FALLBACK = { enabled: true, min_amount: 150, currency: "USD" };

export async function GET() {
  try {
    const res = await fetch(`${WP_URL}/wp-json/nvm/v1/shipping-rule`, {
      headers: serverHeader(),
      next: { revalidate: 600 },
      signal: AbortSignal.timeout(8000),
    });
    const data = res.ok ? await res.json() : null;
    const min = Number(data?.min_amount);
    return NextResponse.json(
      data && typeof data.enabled === "boolean"
        ? {
            enabled: data.enabled,
            min_amount: Number.isFinite(min) ? min : null,
            currency: data.currency || "USD",
          }
        : FALLBACK,
    );
  } catch {
    return NextResponse.json(FALLBACK);
  }
}
