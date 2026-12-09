import { NextResponse } from "next/server";
import { getVisibleCatalog } from "@/lib/wp/catalog";

/* The public catalogue. Members-only products only for a signed-in visitor. */
export async function GET(request) {
  const signedIn = Boolean(request.cookies.get("wp_auth")?.value);
  try {
    const products = await getVisibleCatalog(signedIn);
    return NextResponse.json(
      { products },
      { headers: { "Cache-Control": "private, max-age=60" } },
    );
  } catch (error) {
    return NextResponse.json(
      { error: "The catalogue is temporarily unavailable.", products: [] },
      { status: error?.status === 503 ? 503 : 502 },
    );
  }
}
