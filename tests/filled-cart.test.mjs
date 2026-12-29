/* Run with: node --test tests/*.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { filledCartTarget, missingItems, readFilledCart } from "../src/lib/filled-cart.js";

const SITE = "https://www.volterasciences.com";
const to = (path) => filledCartTarget(new URL(SITE + path))?.href ?? null;
const read = (query) => readFilledCart(new URLSearchParams(query));

test("only our links with an order are sent on, without the tags", () => {
  assert.equal(
    to("/?ref=bestpeptidesprices&pp-add=7:3:2&pp-coupon=TEN&pp_click=12345678"),
    `${SITE}/api/filled-cart?pp-add=7%3A3%3A2&pp-coupon=TEN`,
  );
  assert.equal(to("/?ref=bestpeptidesprices"), null);
  assert.equal(to("/?ref=someaffiliate&pp-add=7:3:2"), null);
  assert.equal(to("/shop?ref=bestpeptidesprices&pp-add=7:3:2"), null);
});

test("the size is added, or the product when it has none", () => {
  assert.deepEqual(read("pp-add=7:3:2,8:0:1&pp-coupon=TEN"), {
    items: [{ id: 3, quantity: 2 }, { id: 8, quantity: 1 }],
    complete: true,
    coupon: "TEN",
  });
  assert.deepEqual(read("pp-add=7:3:1,7:3:1").items, [{ id: 3, quantity: 2 }]);
});

test("a damaged link is never taken for a complete order", () => {
  for (const bad of ["", "pp-add=", "pp-add=x", "pp-add=7:3", "pp-add=0:0:1", "pp-add=7:3:0", "pp-add=7:3:-1"]) {
    assert.deepEqual([read(bad).items, read(bad).complete], [[], false], bad);
  }
  assert.equal(read("pp-add=7:3:1,nonsense").complete, false);
  assert.equal(read(`pp-add=${Array.from({ length: 21 }, (_, i) => `${i + 1}:0:1`)}`).complete, false);
  assert.equal(read("pp-add=7:3:5000").items[0].quantity, 99);
  assert.equal(read("pp-add=7:3:1&pp-coupon=<b>").coupon, null);
});

test("opening the link again does not double the order", () => {
  const wanted = [{ id: 3, quantity: 2 }];
  assert.deepEqual(missingItems(wanted, []), wanted);
  assert.deepEqual(missingItems(wanted, [{ id: 3, quantity: 2 }]), []);
  assert.deepEqual(missingItems(wanted, [{ id: 3, quantity: 1 }, { id: 3, quantity: 1, free: true }]), [{ id: 3, quantity: 1 }]);
});
