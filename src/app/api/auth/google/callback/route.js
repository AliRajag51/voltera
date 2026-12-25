import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  FLOW_COOKIE,
  NEW_ACCOUNT_COOKIE,
  PENDING_COOKIE,
  flowCookieOptions,
  googleConfig,
  localPath,
  newAccountCookieOptions,
  pendingCookieOptions,
  readFlow,
  redeemCode,
} from "@/lib/wp/google-auth";
import { applyGoogleSession, googleSignIn } from "@/lib/wp/google-session";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";

/* Google sends the customer back here with a single-use code. */

function go(origin, path, params = {}) {
  const target = new URL(path, origin);
  for (const [key, value] of Object.entries(params))
    if (value) target.searchParams.set(key, value);
  const res = NextResponse.redirect(target, 302);
  res.headers.set("Cache-Control", "private, no-store");
  // The next page must not look like a visit referred by accounts.google.com.
  res.headers.set("Referrer-Policy", "no-referrer");
  res.cookies.set(FLOW_COOKIE, "", { ...flowCookieOptions, maxAge: 0 });
  return res;
}

const NOTICE = {
  nvm_google_use_password: "google_use_password",
  nvm_google_email: "google_email",
  nvm_access_denied: "google_denied",
  nvm_registration_closed: "google_closed",
};

export async function GET(request) {
  const config = googleConfig();
  if (!config)
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  const limit = rateLimit(`google-callback:${clientKey(request)}`, {
    max: 20,
    windowMs: 60_000,
  });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);

  const { origin, searchParams } = new URL(request.url);
  const jar = await cookies();
  const flow = readFlow(jar.get(FLOW_COOKIE)?.value, searchParams.get("state"));
  if (!flow) return go(origin, "/account", { error: "google_failed" });

  const from = localPath(flow.from);
  // Closing Google's page is not an error.
  if (searchParams.get("error") === "access_denied")
    return go(origin, "/account", { from });

  const code = searchParams.get("code");
  if (!code || code.length > 1000)
    return go(origin, "/account", { error: "google_failed", from });

  let idToken = null;
  try {
    idToken = await redeemCode(config, flow, code, origin);
    if (!idToken)
      return go(origin, "/account", { error: "google_failed", from });

    const result = await googleSignIn(jar, idToken, {
      consent: flow.consent === true,
    });
    // A new account stops at /account first, for the welcome offer and GA4.
    const res = result?.created
      ? go(origin, "/account", { from })
      : go(origin, from || "/account");
    if (!applyGoogleSession(res, jar, result)) {
      return go(origin, "/account", { error: "google_failed", from });
    }
    if (result.created)
      res.cookies.set(NEW_ACCOUNT_COOKIE, "1", newAccountCookieOptions);
    return res;
  } catch (error) {
    if (idToken && error?.code === "nvm_google_link_required") {
      const res = go(origin, "/account", { google: "link", from });
      res.cookies.set(
        PENDING_COOKIE,
        JSON.stringify({ token: idToken, from }),
        pendingCookieOptions,
      );
      return res;
    }
    return go(origin, "/account", {
      error: NOTICE[error?.code] || "google_failed",
      from,
    });
  }
}
