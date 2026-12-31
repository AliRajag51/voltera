import "server-only";
import { getActiveDrops, withDrops } from "./daily-drops";
import { storeApi, wcRest } from "./store-api";
import { nameCertificates } from "@/lib/coa-page";

/*
 * The catalogue, read from WooCommerce and shaped the way Voltera's components
 * already expect (`src/data/products.js` used to be the hand-typed version).
 *
 * WooCommerce is the single source of truth for names, prices, sale prices,
 * stock and certificates. Nothing here invents a number: a value WooCommerce
 * does not hold is left empty, never filled with a plausible placeholder.
 *
 * Read with the read-only REST key so variation prices and the COA Manager's
 * `_coa_pdfs` meta come back in one call per product.
 */

export const CATALOG_TAG = "catalog";
const REVALIDATE = Math.max(30, Number(process.env.CATALOG_REVALIDATE) || 300);

/* WooCommerce category slug -> storefront form. */
const FORM_BY_CATEGORY = {
  lyophilized: "lyophilized",
  "complex-elixirs": "complex-elixirs",
  sprays: "sprays",
  "bac-water": "supplies",
  supplies: "supplies",
};

const ENTITIES = {
  "&amp;": "&",
  "&#038;": "&",
  "&#8211;": "–",
  "&#8212;": "—",
  "&#8217;": "’",
  "&#8216;": "‘",
  "&#8220;": "“",
  "&#8221;": "”",
  "&quot;": '"',
  "&#039;": "'",
  "&nbsp;": " ",
  "&lt;": "<",
  "&gt;": ">",
};

export function decodeText(value = "") {
  return String(value)
    .replace(/&[#a-z0-9]+;/gi, (entity) => ENTITIES[entity.toLowerCase()] ?? entity)
    .trim();
}

export function plainText(html = "") {
  return decodeText(
    String(html)
      .replace(/<br\s*\/?>/gi, " ")
      .replace(/<\/p>/gi, " ")
      .replace(/<[^>]+>/g, "")
      .replace(/\s+/g, " "),
  );
}

/* "10MG" -> "10mg", "5 MG + 5 MG" -> "5mg + 5mg". Other text is left alone. */
function strengthLabel(value = "") {
  return decodeText(value).replace(
    /(\d+(?:\.\d+)?)\s*(mg|ml|mcg|iu)\b/gi,
    (_, amount, unit) => `${amount}${unit.toLowerCase()}`,
  );
}

function amountOf(label = "") {
  const match = String(label).match(/(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : Number.POSITIVE_INFINITY;
}

function money(value) {
  const number = Number(value);
  return value === "" || value == null || !Number.isFinite(number) ? null : number;
}

function metaValue(entity, key) {
  return (entity?.meta_data || []).find((row) => row?.key === key)?.value;
}

/* COA Manager entries -> the record shape the COA library renders. */
function coaRecordsOf(entity) {
  const raw = metaValue(entity, "_coa_pdfs");
  if (!Array.isArray(raw)) return [];

  return raw
    .filter((row) => row && typeof row === "object")
    .map((row) => ({
      id: String(row.entry_id || row.batch || ""),
      lot: String(row.batch || "").trim() || null,
      purity: String(row.purity || "").trim() || null,
      testDate: String(row.test_date || "").trim() || null,
      laboratory: String(row.lab || "").trim() || null,
      labeled: String(row.labeled || "").trim() || null,
      actual: String(row.actual || "").trim() || null,
      pdfUrl: String(row.url || "").trim() || null,
      latest: String(row.latest) === "1",
    }))
    .filter((row) => row.lot || row.pdfUrl)
    .sort((a, b) => {
      if (a.latest !== b.latest) return a.latest ? -1 : 1;
      return String(b.testDate || "").localeCompare(String(a.testDate || ""));
    });
}

function stockFields(entity) {
  const inStock = entity.stock_status === "instock" || entity.stock_status === "onbackorder";
  const managed = entity.manage_stock === true;
  return {
    inStock,
    available: inStock && entity.purchasable !== false,
    stock: managed && Number.isFinite(Number(entity.stock_quantity))
      ? Math.max(0, Number(entity.stock_quantity))
      : null,
  };
}

function priceFields(entity) {
  const price = money(entity.price);
  const regular = money(entity.regular_price);
  return {
    price,
    compareAt: regular != null && price != null && regular > price ? regular : null,
  };
}

function variationLabel(variation, parentName) {
  const options = (variation.attributes || [])
    .map((attribute) => attribute?.option)
    .filter(Boolean);
  if (options.length) return strengthLabel(options.join(" / "));
  // Fall back to the part of "Parent – 10MG" after the parent name.
  const name = decodeText(variation.name || "");
  const tail = name.startsWith(parentName) ? name.slice(parentName.length) : name;
  return strengthLabel(tail.replace(/^[\s–—-]+/, "")) || "Standard";
}

function mapVariation(variation, parent) {
  const records = coaRecordsOf(variation);
  return {
    id: String(variation.id),
    wooId: variation.id,
    label: variationLabel(variation, decodeText(parent.name)),
    attributes: (variation.attributes || []).map((attribute) => ({
      attribute: attribute.name,
      value: attribute.option,
    })),
    image: variation.image?.src || null,
    menuOrder: Number(variation.menu_order) || 0,
    ...priceFields(variation),
    ...stockFields(variation),
    coa: records[0] || null,
    coaRecords: records,
  };
}

function defaultVariantIndex(product, variants) {
  const wanted = product.default_attributes || [];
  if (wanted.length) {
    const index = variants.findIndex((variant) =>
      wanted.every((want) =>
        variant.attributes.some(
          (have) =>
            String(have.attribute).toLowerCase() === String(want.name).toLowerCase() &&
            String(have.value).toLowerCase() === String(want.option).toLowerCase(),
        ),
      ),
    );
    if (index >= 0) return index;
  }
  const firstInStock = variants.findIndex((variant) => variant.inStock);
  return firstInStock >= 0 ? firstInStock : 0;
}

// Sizes printed on the package of products whose name and certificate give none.
const PACKAGE_SIZE = {
  "copper-peptide-tallow-lip-balm": "5g",
  "ghk-cu-spiral-syringe-serum": "10g",
  "pdrn-spiral-syringe-serum": "10g",
  "snap-8-ghk-serum": "30ml",
};

const AMOUNT = /\d+(?:\.\d+)?\s*(?:mg|ml|mcg|iu|g)\b/gi;

/**
 * The dosage of a product sold in one strength only: the one in its name
 * ("MT-2 10MG"), else its certificate, its WooCommerce size, or its package.
 * A blend names two amounts, so its total comes from the certificate.
 */
function singleStrength(product, name, records) {
  const named = name.match(AMOUNT) || [];
  if (named.length === 1) return strengthLabel(named[0]);

  const labeled = records.map((record) => record.labeled).find(Boolean);
  const tested = String(labeled || "").match(/^(\d+(?:\.\d+)?)\s*([a-z]+)?/i);
  if (tested) return `${Number(tested[1])}${(tested[2] || "mg").toLowerCase()}`;

  const option = (product.attributes || []).find((attribute) => attribute?.options?.length)
    ?.options?.[0];
  return option ? strengthLabel(option) : PACKAGE_SIZE[product.slug] || "Standard";
}

function mapProduct(product, variations) {
  const name = decodeText(product.name);
  const categories = (product.categories || []).map((category) => ({
    slug: category.slug,
    name: decodeText(category.name),
  }));
  const form =
    categories.map((category) => FORM_BY_CATEGORY[category.slug]).find(Boolean) || null;

  let variants;
  if (product.type === "variable") {
    // A strength switched off in WooCommerce ("Enabled" unticked) is private there;
    // WordPress hides it, so it is hidden here too.
    variants = variations
      .filter((variation) => variation.status === "publish")
      .map((variation) => mapVariation(variation, product))
      .filter((variant) => variant.price != null)
      .sort((a, b) => a.menuOrder - b.menuOrder || amountOf(a.label) - amountOf(b.label));
  } else {
    const records = coaRecordsOf(product);
    variants = [
      {
        id: String(product.id),
        wooId: product.id,
        label: singleStrength(product, name, records),
        attributes: [],
        image: null,
        menuOrder: 0,
        ...priceFields(product),
        ...stockFields(product),
        coa: records[0] || null,
        coaRecords: records,
      },
    ];
  }

  const wpImages = (product.images || []).map((image) => image?.src).filter(Boolean);
  const defaultVariant = defaultVariantIndex(product, variants);

  // Images come from WooCommerce: each strength shows its own variation
  // image when it has one, otherwise the product photo.
  for (const variant of variants) {
    variant.image = variant.image || wpImages[0] || null;
  }
  const cover = variants[defaultVariant]?.image || wpImages[0] || null;
  const images = [cover, ...wpImages.filter((src) => src !== cover)];
  const certificates = variants.flatMap((variant) =>
    variant.coaRecords.map((record) => ({ ...record, variant: variant.label })),
  );

  return {
    id: String(product.id),
    wooId: product.id,
    type: product.type,
    slug: product.slug,
    name,
    category: categories[0]?.name || "Research Compounds",
    categories,
    form,
    description:
      plainText(product.short_description) ||
      plainText(product.description) ||
      `${name} supplied for laboratory research and analytical use only.`,
    longDescription: plainText(product.description),
    image: images[0] || null,
    gallery: images.slice(1),
    badge: product.featured ? "Featured" : null,
    menuOrder: Number(product.menu_order) || 0,
    active:
      product.status === "publish" &&
      product.catalog_visibility !== "hidden" &&
      variants.length > 0,
    variants,
    defaultVariant,
    coa: variants[defaultVariant]?.coa?.pdfUrl || certificates.find((c) => c.pdfUrl)?.pdfUrl || null,
    certificates,
    kitEligible: form !== "supplies",
  };
}

async function allPages(path) {
  const rows = [];
  for (let page = 1; page <= 10; page += 1) {
    const join = path.includes("?") ? "&" : "?";
    const { data, totalPages } = await wcRest(`${path}${join}per_page=100&page=${page}`, {
      revalidate: REVALIDATE,
      tags: [CATALOG_TAG],
    });
    if (!Array.isArray(data)) break;
    rows.push(...data);
    if (page >= totalPages || data.length < 100) break;
  }
  return rows;
}

/**
 * IDs WooCommerce shows to a signed-out visitor. WordPress's "Restricted
 * Products Gate" hides members-only products from the public Store API, so
 * this list is the single source of truth for what the public may see.
 */
async function getPublicIds() {
  const ids = new Set();
  for (let page = 1; page <= 5; page += 1) {
    const { data } = await storeApi(
      '/products?per_page=100&page=' + page + '&_fields=id',
      { revalidate: REVALIDATE, tags: [CATALOG_TAG] },
    );
    if (!Array.isArray(data)) break;
    for (const row of data) ids.add(row.id);
    if (data.length < 100) break;
  }
  return ids;
}

/** WooCommerce's own rows for every published product, members-only ones too. */
export const getProductRows = () => allPages("/products?status=publish&orderby=menu_order&order=asc");

/**
 * Every published product, with variations and certificates.
 * Cached per request URL for CATALOG_REVALIDATE seconds (default 300).
 */
export async function getCatalog() {
  const [products, variations, publicIds] = await Promise.all([
    getProductRows(),
    // Every strength of every product in one request. Asking product by product
    // took a dozen requests per refresh and overloaded WordPress. A failure is
    // thrown, never read as "no strengths": that would hide those products.
    allPages("/variations"),
    // If the public list cannot be read, treat everything as members-only
    // rather than risk showing a restricted product.
    getPublicIds().catch(() => new Set()),
  ]);

  const byParent = new Map();
  for (const variation of variations) {
    const list = byParent.get(variation.parent_id);
    if (list) list.push(variation);
    else byParent.set(variation.parent_id, [variation]);
  }

  const catalog = products
    .filter((product) => ["simple", "variable"].includes(product.type))
    .map((product) => ({
      ...mapProduct(product, byParent.get(product.id) || []),
      membersOnly: !publicIds.has(product.id),
    }))
    .filter((product) => product.variants.length > 0)
    .sort((a, b) => a.menuOrder - b.menuOrder || a.name.localeCompare(b.name));
  return nameCertificates(catalog);
}

/**
 * The catalogue as listed. As on WordPress, every visitor sees every product;
 * a signed-out visitor who opens a product (or adds a members-only one) is
 * sent to the "Unlock Our Complete Catalog" popup instead.
 *
 * getCatalog() has the shop's normal prices; a Daily Drop is added here, at the
 * moment of the request, so it starts and ends at midnight to the second.
 */
export async function getVisibleCatalog() {
  const [catalog, drops] = await Promise.all([getCatalog(), getActiveDrops()]);
  return catalog.map((product) => withDrops(product, drops));
}

export async function getCatalogProduct(slug) {
  const catalog = await getVisibleCatalog();
  return catalog.find((product) => product.slug === slug) || null;
}
