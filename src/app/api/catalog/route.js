import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { PASS_COOKIE, passesPrism } from "@/lib/prism-pass";
import { getVisibleCatalog } from "@/lib/wp/catalog";

/* The catalogue, listed for every visitor as on WordPress (once PRISM, when on, admits them). */
export async function GET() {
  if (!(await passesPrism((await cookies()).get(PASS_COOKIE)?.value))) {
    return NextResponse.json({ products: [] }, { status: 403, headers: { "Cache-Control": "private, no-store" } });
  }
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
