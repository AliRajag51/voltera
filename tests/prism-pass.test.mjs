/* Run with: node --test tests/*.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { PASS_SECONDS, newPass, serverHeaderValue, sign, validAnswer, validPass } from "../src/lib/prism-pass.js";

const key = "k".repeat(40);
const at = 1_800_000_000;
const state = "ab".repeat(32);

test("a pass works until it expires, and only with the right key", async () => {
  const pass = await newPass(key, at);
  assert.equal(await validPass(key, pass, at + 1), true);
  assert.equal(await validPass(key, pass, at + PASS_SECONDS), false);
  assert.equal(await validPass("x".repeat(40), pass, at + 1), false);
  assert.equal(await validPass(key, pass.replace(/^\d+/, String(at + PASS_SECONDS + 1)), at + 5), false);
  for (const bad of ["", undefined, "1", `${at + 5}.`, `${pass}0`]) assert.equal(await validPass(key, bad, at), false);
});

test("WordPress's answer is tied to one browser and cannot be used as a pass", async () => {
  const expires = at + 120;
  const answer = `${expires}.${await sign(key, `voltera-prism|answer|v1|${expires}|${state}`)}`;
  assert.equal(await validAnswer(key, state, answer, at), true);
  assert.equal(await validAnswer(key, "cd".repeat(32), answer, at), false);
  assert.equal(await validAnswer(key, "", answer, at), false);
  assert.equal(await validAnswer(key, state, answer, expires), false);
  assert.equal(await validPass(key, answer, at), false);
});

test("the server header is not the key", async () => {
  assert.match(await serverHeaderValue(key), /^[0-9a-f]{64}$/);
  await assert.rejects(serverHeaderValue(""));
});
