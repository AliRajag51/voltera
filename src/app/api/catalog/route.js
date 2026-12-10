import { NextResponse } from "next/server";
import { getVisibleCatalog } from "@/lib/wp/catalog";

/* The catalogue, listed for every visitor as on WordPress. */
export async function GET() {
  try {
    const products = await getVisibleCatalog();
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
