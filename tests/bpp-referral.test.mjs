/* Run with: node --test tests/*.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { BPP_COOKIE, carryReferral, decodeReferral, isOurTag, referralHeaders, referralUpdate, rememberReferral } from "../src/lib/bpp-referral.js";

const NOW = Date.UTC(2026, 11, 28, 12);
const T = NOW / 1000;
const ID = "8f14e45f-ceea-467f-9f3b-1b2f4c5d6e7f";
const OTHER = "11111111-2222-4333-8444-555555555555";
const run = (search, cookieValue = "", more = {}) =>
  referralUpdate({ url: new URL(`https://www.volterasciences.com/products/x${search}`), cookieValue, now: NOW, ...more });

test("our link is remembered with its click id", () => {
  assert.equal(run(`?ref=bestpeptidesprices&pp_click=${ID}`), `1.${ID}.${T}`);
  assert.equal(run("?ref=bestpeptidesprices"), `1.-.${T}`);
  assert.equal(run(`?pp_click=${ID}`), `1.${ID}.${T}`);
});

test("other visits and other affiliates change nothing", () => {
  assert.equal(run(""), null);
  assert.equal(run("?ref=someaffiliate"), null);
  assert.equal(run(`?ref=peptideaffiliate&pp_click=${ID}`), null);
  assert.equal(run("?ref=bestpeptidesprices&pp_click=<script>"), `1.-.${T}`);
});

test("a held click stays; only a new click of ours replaces it", () => {
  const held = `1.${ID}.${T - 100}`;
  assert.equal(run("", held), null);
  assert.equal(run("?ref=bestpeptidesprices", held), null);
  assert.equal(run(`?ref=bestpeptidesprices&pp_click=${ID}`, held), null, "a reload does not extend the window");
  assert.equal(run(`?ref=bestpeptidesprices&pp_click=${OTHER}`, held), `1.${OTHER}.${T}`);
});

test("an expired or damaged cookie counts as none", () => {
  assert.equal(decodeReferral(`1.${ID}.${T - 31 * 86400}`, { now: NOW }), null);
  assert.equal(run("?ref=bestpeptidesprices", "nonsense"), `1.-.${T}`);
});

test("a privacy choice leaves the click id out, also afterwards", () => {
  assert.equal(run(`?ref=bestpeptidesprices&pp_click=${ID}`, "", { anonymous: true }), `1.-.${T}`);
  assert.equal(run("", `1.${ID}.${T - 5}`, { anonymous: true }), `1.-.${T - 5}`);
});

test("checkout on another domain, and orders placed by a server", () => {
  const held = `1.${ID}.${Math.floor(Date.now() / 1000)}`;
  assert.equal(carryReferral(new URL("https://pay.example/checkout"), held).searchParams.get(BPP_COOKIE), held);
  assert.equal(carryReferral(new URL("https://pay.example/checkout"), "").search, "");
  assert.deepEqual(referralHeaders(held), { "X-BPP-Ref": held });
  assert.deepEqual(referralHeaders("bad"), {});
});

test("the cookie is first-party, unreadable to scripts and shared with checkout", () => {
  const set = [];
  const request = { nextUrl: new URL(`https://www.volterasciences.com/?ref=bestpeptidesprices&pp_click=${ID}`), cookies: { get: () => undefined } };
  rememberReferral(request, { cookies: { set: (...a) => set.push(a) } }, { domain: "volterasciences.com" });
  const [name, value, options] = set[0];
  assert.equal(name, "bpp_ref");
  assert.ok(value.startsWith(`1.${ID}.`));
  assert.deepEqual(options, { httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge: 2592000, domain: "volterasciences.com" });
  assert.doesNotThrow(() => rememberReferral({}, {}));
});

test("only our exact tag is ours", () => {
  assert.ok(isOurTag("bestpeptidesprices"));
  for (const ref of ["peptideaffiliate", "BestPeptides", "", "86"]) assert.ok(!isOurTag(ref));
});
