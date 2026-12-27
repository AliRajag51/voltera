import test from "node:test";
import assert from "node:assert/strict";
import { certificatesOf, nameCertificates, purityText } from "../src/lib/coa-page.js";

const cert = (id, lot, pdfUrl = "https://x/a.pdf") => ({ id, lot, pdfUrl });
const product = (slug, ...variants) => ({
  slug,
  variants: variants.map(([label, ...coaRecords]) => ({ label, coa: coaRecords[0] || null, coaRecords })),
});
const slugs = (products) => certificatesOf(nameCertificates(products)).map(({ record }) => record.slug);

test("a certificate's address is its batch number", () => {
  assert.deepEqual(slugs([product("a", ["10mg", cert("1", "RT60.05.28.26")])]), ["rt60-05-28-26"]);
});

test("a batch filed for two strengths, or two products, gets separate addresses", () => {
  assert.deepEqual(slugs([product("a", ["10mg", cert("1", "V.1")], ["20mg", cert("2", "V.1")])]), ["v-1-10mg", "v-1-20mg"]);
  assert.deepEqual(slugs([product("a", ["5mg", cert("1", "V")]), product("b", ["5mg", cert("2", "V")])]), ["v-5mg-a", "v-5mg-b"]);
  const same = slugs([product("a", ["5mg", cert("1", "V"), cert("2", "V")])]);
  assert.equal(new Set(same).size, 2);
});

test("only certificates with a document count, and the card's copy has the address", () => {
  const p = product("a", ["10mg", cert("1", "X1")], ["20mg", cert("2", "X2", null)], ["30mg"]);
  assert.deepEqual(slugs([p]), ["x1"]);
  assert.equal(p.variants[0].coa.slug, "x1");
  assert.equal(p.variants[1].coa.slug, undefined);
});

test("purity is written with one percent sign", () => {
  assert.deepEqual([purityText("99.90"), purityText("99.90 %"), purityText("Pass"), purityText(null)], ["99.90%", "99.90%", "Pass", ""]);
});
