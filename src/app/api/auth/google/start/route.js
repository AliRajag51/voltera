import { NextResponse } from "next/server";
import {
  FLOW_COOKIE,
  authorizeUrl,
  flowCookieOptions,
  googleConfig,
  localPath,
  newFlow,
} from "@/lib/wp/google-auth";
import { sameOrigin, forbidden } from "@/lib/wp/same-origin";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";

/* The "Continue with Google" button: a plain form post, so another site cannot
   start a sign-in here and nothing prefetches it. */
export async function POST(request) {
  const config = googleConfig();
  if (!config)
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  const limit = rateLimit(`google-start:${clientKey(request)}`, {
    max: 20,
    windowMs: 60_000,
  });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);
  if (!sameOrigin(request)) return forbidden();

  const form = await request.formData().catch(() => new FormData());
  const flow = newFlow({
    from: localPath(form.get("from")),
    consent: form.get("marketing_consent") === "1",
  });
  const res = NextResponse.redirect(
    authorizeUrl(config, flow, new URL(request.url).origin),
    303,
  );
  res.cookies.set(FLOW_COOKIE, JSON.stringify(flow), flowCookieOptions);
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}
