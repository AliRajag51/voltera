/* Run with: node --test tests/*.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { OFF_PASS_SECONDS, PASS_SECONDS, answerKind, localPreview, newPass, passKind, prismGateOn, serverHeaderValue, sign } from "../src/lib/prism-pass.js";

const key = "k".repeat(40);
const at = 1_800_000_000;
const state = "ab".repeat(32);

test("a pass works until it expires, and only with the right key", async () => {
  const pass = await newPass(key, "prism", at);
  assert.equal(await passKind(key, pass, at + 1), "prism");
  assert.equal(await passKind(key, pass, at + PASS_SECONDS), null);
  assert.equal(await passKind("x".repeat(40), pass, at + 1), null);
  assert.equal(await passKind(key, pass.replace(/^\d+/, String(at + PASS_SECONDS + 1)), at + 5), null);
  for (const bad of ["", undefined, "1", `${at + 5}.`, `${pass}0`]) assert.equal(await passKind(key, bad, at), null);
});

test("WordPress's answer is tied to one browser and cannot be used as a pass", async () => {
  const expires = at + 120;
  const answer = `${expires}.${await sign(key, `voltera-prism|answer|v1|${expires}|${state}`)}`;
  assert.equal(await answerKind(key, state, answer, at), "prism");
  assert.equal(await answerKind(key, "cd".repeat(32), answer, at), null);
  assert.equal(await answerKind(key, "", answer, at), null);
  assert.equal(await answerKind(key, state, answer, expires), null);
  assert.equal(await passKind(key, answer, at), null);
});

test("the server header is not the key", async () => {
  assert.match(await serverHeaderValue(key), /^[0-9a-f]{64}$/);
  await assert.rejects(serverHeaderValue(""));
});

test("with PRISM off on WordPress the pass is a shorter one that says so", async () => {
  const expires = at + 120;
  const answer = `${expires}.${await sign(key, `voltera-prism|answer-off|v1|${expires}|${state}`)}`;
  assert.equal(await answerKind(key, state, answer, at), "off");
  const pass = await newPass(key, "off", at);
  assert.equal(await passKind(key, pass, at + 1), "off");
  assert.equal(await passKind(key, pass, at + OFF_PASS_SECONDS), null);
});

test("the local preview switch only works in next dev, never on a built or hosted site", () => {
  const saved = { ...process.env };
  try {
    Object.assign(process.env, { PRISM_GATE: "on", PRISM_LOCAL_PREVIEW: "on" });
    delete process.env.VERCEL;
    process.env.NODE_ENV = "development";
    assert.equal(localPreview(), true);
    assert.equal(prismGateOn(), false);
    for (const env of [{ NODE_ENV: "production" }, { NODE_ENV: "test" }, { NODE_ENV: "development", VERCEL: "1" }]) {
      Object.assign(process.env, env);
      assert.equal(localPreview(), false);
      assert.equal(prismGateOn(), true);
    }
  } finally {
    for (const name of ["PRISM_GATE", "PRISM_LOCAL_PREVIEW", "VERCEL", "NODE_ENV"]) {
      if (saved[name] === undefined) delete process.env[name];
      else process.env[name] = saved[name];
    }
  }
});
