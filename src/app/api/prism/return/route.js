import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { safePath } from "@/lib/wp/safe-path";
import { CONFIRMED_COOKIE, OFF_PASS_SECONDS, PASS_COOKIE, PASS_SECONDS, STATE_COOKIE, answerKind, newPass } from "@/lib/prism-pass";

/* A visitor PRISM admitted comes back from WordPress. See src/lib/prism-pass.js. */
export const dynamic = "force-dynamic";

const RETRY_PAGE = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Voltera Sciences</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,sans-serif;color:#14284b;background:#f4f7fa"><main style="max-width:26rem;padding:2rem;text-align:center">
<h1 style="font-size:1.5rem">We couldn't confirm your access</h1><p>Please allow cookies for this site and try again.</p>
<p><a href="/" style="display:inline-block;padding:.75rem 1.5rem;border-radius:2rem;background:#14284b;color:#fff;text-decoration:none">Try again</a></p>
<p>Need help? <a href="mailto:support@volterasciences.com" style="color:#14284b">support@volterasciences.com</a></p></main></body></html>`;

export async function GET(request) {
  const url = new URL(request.url);
  const [state, path = ""] = ((await cookies()).get(STATE_COOKIE)?.value || "").split(".");
  const secret = process.env.NVM_BRIDGE_KEY;
  const admitted = await answerKind(secret, state, url.searchParams.get("answer"));

  // A bad or old answer (usually blocked cookies) stops here: every other page
  // would send the visitor straight back to PRISM, in a loop.
  const response = admitted
    ? NextResponse.redirect(new URL(safePath(Buffer.from(path, "base64url").toString("utf8"), "/"), url.origin), 302)
    : new NextResponse(RETRY_PAGE, { status: 400, headers: { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex" } });
  if (admitted) {
    response.cookies.set(PASS_COOKIE, await newPass(secret, admitted), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: admitted === "prism" ? PASS_SECONDS : OFF_PASS_SECONDS,
    });
    // Read by the script in app/layout.jsx. Not when PRISM was off: the 21+ pop-up asks instead.
    response.cookies.set(CONFIRMED_COOKIE, admitted === "prism" ? "1" : "", {
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: admitted === "prism" ? PASS_SECONDS : 0,
    });
  }
  response.cookies.set(STATE_COOKIE, "", { path: "/api/prism/return", maxAge: 0 });
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
