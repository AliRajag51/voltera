import { NextResponse } from "next/server";
import { getCatalog } from "@/lib/wp/catalog";

/* The public catalogue, for client surfaces that load it lazily. */
export async function GET() {
  try {
    const products = await getCatalog();
    return NextResponse.json(
      { products },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
    );
  } catch (error) {
    return NextResponse.json(
      { error: "The catalogue is temporarily unavailable.", products: [] },
      { status: error?.status === 503 ? 503 : 502 },
    );
  }
}
