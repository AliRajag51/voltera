import { NextResponse } from "next/server";
import { isBogoLive } from "@/lib/wp/bogo";

// Is a buy-one-get-one offer running? Asked by the browser after the page has
// loaded, so checking WooCommerce never holds a page up.
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    { live: await isBogoLive() },
    { headers: { "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600" } },
  );
}
