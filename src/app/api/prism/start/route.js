import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { safePath } from "@/lib/wp/safe-path";
import { STATE_COOKIE, STATE_SECONDS, prismGateOn } from "@/lib/prism-pass";

/* Sends a visitor to PRISM's entrance on WordPress. See src/lib/prism-pass.js. */
export const dynamic = "force-dynamic";

export async function GET(request) {
  const url = new URL(request.url);
  const to = safePath(url.searchParams.get("to"), "/shop").slice(0, 1500);
  if (!prismGateOn()) return NextResponse.redirect(new URL(to, url.origin), 302);

  const state = randomBytes(32).toString("hex");
  const entrance = new URL("/", process.env.WOOCOMMERCE_URL);
  entrance.searchParams.set("voltera_prism", state);

  const response = NextResponse.redirect(entrance, 302);
  response.cookies.set(STATE_COOKIE, `${state}.${Buffer.from(to).toString("base64url")}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/prism/return",
    maxAge: STATE_SECONDS,
  });
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
