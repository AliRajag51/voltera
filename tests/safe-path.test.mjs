/* Run with: node --test tests/*.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { safePath } from "../src/lib/wp/safe-path.js";

test("ordinary paths are kept exactly", () => {
  for (const path of ["/", "/shop", "/products/vls-3rt?size=10mg&a=%2F#top", "/checkout", "/api/checkout?from=/cart", "/a//b", "/?u=https://x.com"]) {
    assert.equal(safePath(path, null), path);
  }
});

test("nothing that a browser reads as another site gets through", () => {
  const bad = ["//evil.com", "/\\evil.com", "/\t/evil.com", "/\t\\evil.com", "/\n/evil.com", "/\r/evil.com", "\t//evil.com",
    "/.//evil.com", "/x/..//evil.com", "https://evil.com", "javascript:alert(1)", "evil.com", "", null, undefined, 5];
  for (const path of bad) assert.equal(safePath(path, null), null, JSON.stringify(path));
  assert.equal(safePath("//evil.com"), "/");
});
