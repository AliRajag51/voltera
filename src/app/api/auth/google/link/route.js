import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  PENDING_COOKIE,
  googleConfig,
  localPath,
  pendingCookieOptions,
  readPending,
} from "@/lib/wp/google-auth";
import { applyGoogleSession, googleSignIn } from "@/lib/wp/google-session";
import { sameOrigin, forbidden } from "@/lib/wp/same-origin";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";

/*
 * An account with this email already exists. Registration never verified
 * emails, so its password is asked for once before Google is connected to it.
 */

const EXPIRED =
  "That Google sign-in has expired. Please choose Continue with Google again.";
const MESSAGES = {
  nvm_bad_credentials: "That password is not correct.",
  nvm_throttled: "Too many attempts. Wait a few minutes and try again.",
  nvm_google_use_password:
    "Please sign in to this account with your email and password.",
  nvm_access_denied: "This account cannot sign in here.",
};

function json(body, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
const forget = (res) => {
  res.cookies.set(PENDING_COOKIE, "", { ...pendingCookieOptions, maxAge: 0 });
  return res;
};

export async function GET() {
  if (!googleConfig()) return json({ error: "Not found." }, 404);
  const pending = readPending((await cookies()).get(PENDING_COOKIE)?.value);
  return json({ email: pending?.email || null });
}

export async function POST(request) {
  if (!googleConfig()) return json({ error: "Not found." }, 404);
  const limit = rateLimit(`google-link:${clientKey(request)}`, {
    max: 10,
    windowMs: 60_000,
  });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);
  if (!sameOrigin(request)) return forbidden();

  const jar = await cookies();
  const pending = readPending(jar.get(PENDING_COOKIE)?.value);
  if (!pending) return forget(json({ error: EXPIRED, expired: true }, 400));

  const body = await request.json().catch(() => ({}));
  const password = String(body?.password ?? "");
  if (!password || password.length > 4096)
    return json({ error: "Enter your password." }, 400);

  try {
    const result = await googleSignIn(jar, pending.token, { password });
    const res = json({
      ok: true,
      to: localPath(pending.from, "/account"),
    });
    if (!applyGoogleSession(res, jar, result))
      throw new Error("unusable session");
    return forget(res);
  } catch (error) {
    if (error?.code === "nvm_google_invalid")
      return forget(json({ error: EXPIRED, expired: true }, 400));
    const known = MESSAGES[error?.code];
    return json(
      {
        error:
          known ||
          "Google sign-in is temporarily unavailable. Please try again.",
      },
      known ? error.status : 502,
    );
  }
}
