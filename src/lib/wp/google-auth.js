import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/*
 * "Continue with Google": the OAuth authorization-code flow with PKCE.
 *
 * Google's answer is redeemed server to server and only its signed ID token
 * goes on to WordPress, which checks the signature itself and decides who the
 * customer is (voltera-commerce/modules/google-login.php). Nothing here grants
 * a session on its own.
 *
 * Off unless GOOGLE_LOGIN_ENABLED=on and both credentials are set.
 * Plain functions only, so Node tests can load this file.
 */

const AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const ISSUERS = ["https://accounts.google.com", "accounts.google.com"];
const TEN_MINUTES = 60 * 10;

/** What the browser was sent to Google with; checked when it comes back. */
export const FLOW_COOKIE = "g_flow";
/** A verified Google account waiting for its existing password, once. */
export const PENDING_COOKIE = "g_pending";
/** Readable marker: this visit just created an account (welcome popup, GA4). */
export const NEW_ACCOUNT_COOKIE = "g_new";

const secure = process.env.NODE_ENV === "production";
export const flowCookieOptions = {
  httpOnly: true,
  secure,
  sameSite: "lax", // Google's return is a cross-site page load
  path: "/api/auth/google",
  maxAge: TEN_MINUTES,
};
export const pendingCookieOptions = {
  ...flowCookieOptions,
  sameSite: "strict",
};
export const newAccountCookieOptions = {
  httpOnly: false,
  secure,
  sameSite: "lax",
  path: "/",
  maxAge: 300,
};

/**
 * A path on this site, or the fallback. Parsed the way browsers do, which also
 * catches "/<tab>/evil.com" and "/.//evil.com".
 */
export function localPath(value, fallback = "") {
  if (typeof value !== "string" || !value.startsWith("/") || value.length > 500) return fallback;
  try {
    const url = new URL(value, "https://local.invalid");
    if (url.origin !== "https://local.invalid" || url.pathname.startsWith("//")) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}

export function googleConfig(env = process.env) {
  const id = env.GOOGLE_CLIENT_ID;
  const secret = env.GOOGLE_CLIENT_SECRET;
  if (env.GOOGLE_LOGIN_ENABLED !== "on" || !id || !secret) return null;
  return { id, secret };
}

const redirectUri = (origin) => `${origin}/api/auth/google/callback`;
const isToken = (value) =>
  typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);

function sameText(a, b) {
  if (!isToken(a) || !isToken(b)) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

export function newFlow({ from, consent }) {
  const random = () => randomBytes(32).toString("base64url");
  return {
    state: random(),
    nonce: random(),
    verifier: random(),
    from,
    consent: consent === true,
  };
}

export function authorizeUrl(config, flow, origin) {
  const url = new URL(AUTHORIZE_URL);
  url.search = new URLSearchParams({
    client_id: config.id,
    redirect_uri: redirectUri(origin),
    response_type: "code",
    scope: "openid email profile",
    state: flow.state,
    nonce: flow.nonce,
    code_challenge: createHash("sha256")
      .update(flow.verifier)
      .digest("base64url"),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return url;
}

/** The held flow, only if `state` proves this browser started it. */
export function readFlow(cookieValue, state) {
  try {
    const flow = JSON.parse(cookieValue);
    if (
      !sameText(state, flow?.state) ||
      !isToken(flow.nonce) ||
      !isToken(flow.verifier)
    )
      return null;
    return flow;
  } catch {
    return null;
  }
}

/** The ID token's contents. NOT proof of anything: WordPress checks the signature. */
export function tokenClaims(idToken) {
  try {
    const parts = idToken.split(".");
    if (parts.length !== 3 || idToken.length > 3500) return null;
    const claims = JSON.parse(
      Buffer.from(parts[1], "base64url").toString("utf8"),
    );
    return claims && typeof claims === "object" ? claims : null;
  } catch {
    return null;
  }
}

export function validClaims(claims, config, flow, now = Date.now()) {
  return (
    !!claims &&
    ISSUERS.includes(claims.iss) &&
    claims.aud === config.id &&
    sameText(claims.nonce, flow.nonce) &&
    Number(claims.exp) * 1000 > now
  );
}

/** Redeem the single-use code. Returns the ID token, or null. */
export async function redeemCode(config, flow, code, origin) {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: config.id,
      client_secret: config.secret,
      redirect_uri: redirectUri(origin),
      grant_type: "authorization_code",
      code_verifier: flow.verifier,
    }),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) return null;
  const idToken = (await res.json())?.id_token;
  if (
    typeof idToken !== "string" ||
    !validClaims(tokenClaims(idToken), config, flow)
  )
    return null;
  return idToken;
}

/** The waiting account, or null. */
export function readPending(cookieValue) {
  try {
    const pending = JSON.parse(cookieValue);
    const claims = tokenClaims(pending?.token);
    if (!claims || typeof claims.email !== "string") return null;
    return { token: pending.token, from: pending.from, email: claims.email };
  } catch {
    return null;
  }
}
