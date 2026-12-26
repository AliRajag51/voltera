import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { safePath } from "@/lib/wp/safe-path";
import { CONFIRMED_COOKIE, PASS_COOKIE, PASS_SECONDS, STATE_COOKIE, newPass, validAnswer } from "@/lib/prism-pass";

/* A visitor PRISM admitted comes back from WordPress. See src/lib/prism-pass.js. */
export const dynamic = "force-dynamic";

export async function GET(request) {
  const url = new URL(request.url);
  const [state, path = ""] = ((await cookies()).get(STATE_COOKIE)?.value || "").split(".");
  const secret = process.env.NVM_BRIDGE_KEY;
  const admitted = await validAnswer(secret, state, url.searchParams.get("answer"));

  // A bad or old answer ends on the home page, which is open, so nothing can loop.
  const to = admitted ? safePath(Buffer.from(path, "base64url").toString("utf8"), "/shop") : "/";
  const response = NextResponse.redirect(new URL(to, url.origin), 302);
  if (admitted) {
    response.cookies.set(PASS_COOKIE, await newPass(secret), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: PASS_SECONDS,
    });
    // Read by the script in app/layout.jsx.
    response.cookies.set(CONFIRMED_COOKIE, "1", {
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: PASS_SECONDS,
    });
  }
  response.cookies.set(STATE_COOKIE, "", { path: "/api/prism/return", maxAge: 0 });
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
