/* Run with: node --test tests/*.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  authorizeUrl,
  googleConfig,
  localPath,
  newFlow,
  readFlow,
  readPending,
  tokenClaims,
  validClaims,
} from "../src/lib/wp/google-auth.js";
import { detectTouch } from "../src/lib/attribution.js";

const config = { id: "1-a.apps.googleusercontent.com", secret: "s" };
const jwt = (claims) => `h.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.s`;

test("off unless switched on with both credentials", () => {
  const all = { GOOGLE_LOGIN_ENABLED: "on", GOOGLE_CLIENT_ID: "a", GOOGLE_CLIENT_SECRET: "b" };
  assert.deepEqual(googleConfig(all), { id: "a", secret: "b" });
  assert.equal(googleConfig({}), null);
  for (const key of Object.keys(all)) assert.equal(googleConfig({ ...all, [key]: "" }), null);
  assert.equal(googleConfig({ ...all, GOOGLE_LOGIN_ENABLED: "off" }), null);
});

test("Google gets the PKCE challenge, never the verifier or the secret", () => {
  const flow = newFlow({ from: "/shop", consent: true });
  const url = authorizeUrl(config, flow, "https://www.volterasciences.com");
  assert.equal(url.origin, "https://accounts.google.com");
  assert.equal(url.searchParams.get("redirect_uri"), "https://www.volterasciences.com/api/auth/google/callback");
  assert.equal(
    url.searchParams.get("code_challenge"),
    createHash("sha256").update(flow.verifier).digest("base64url"),
  );
  assert.ok(!url.href.includes(flow.verifier));
});

test("only the browser that started may finish", () => {
  const flow = newFlow({ from: "", consent: false });
  const cookie = JSON.stringify(flow);
  assert.deepEqual(readFlow(cookie, flow.state), flow);
  assert.equal(readFlow(cookie, newFlow({}).state), null);
  assert.equal(readFlow(cookie, null), null);
  assert.equal(readFlow(undefined, flow.state), null);
  assert.equal(readFlow("{", flow.state), null);
  assert.equal(readFlow("{}", undefined), null);
});

test("a return path can never leave the site", () => {
  assert.equal(localPath("/shop?a=1#b"), "/shop?a=1#b");
  for (const bad of ["//evil.com", "/\\evil.com", "/\t/evil.com", "/\n/evil.com", "/.//evil.com", "https://evil.com", "", null, 5]) {
    assert.equal(localPath(bad, "/account"), "/account", JSON.stringify(bad));
  }
});

test("claims must be for this store, this attempt, and current", () => {
  const flow = newFlow({});
  const good = { iss: "https://accounts.google.com", aud: config.id, nonce: flow.nonce, exp: Date.now() / 1000 + 60 };
  assert.equal(validClaims(good, config, flow), true);
  for (const bad of [{ iss: "https://evil.test" }, { aud: "x" }, { nonce: "x" }, { nonce: undefined }, { exp: 1 }, { exp: undefined }]) {
    assert.equal(validClaims({ ...good, ...bad }, config, flow), false, JSON.stringify(bad));
  }
  assert.equal(validClaims(null, config, flow), false);
  assert.equal(tokenClaims("rubbish"), null);
});

test("a damaged waiting cookie is ignored", () => {
  assert.equal(readPending(undefined), null);
  assert.equal(readPending("{}"), null);
  assert.equal(readPending(JSON.stringify({ token: jwt({ email: "a@b.co" }), from: "/shop" })).email, "a@b.co");
});

test("returning from Google sign-in is not a Google search visit", () => {
  const page = new URL("https://www.volterasciences.com/account");
  assert.equal(detectTouch(page, "https://accounts.google.com/"), null);
  assert.equal(detectTouch(page, "https://www.google.com/").t, "organic");
});
