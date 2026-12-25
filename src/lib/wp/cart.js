import "server-only";
import { decodeText } from "./catalog";

/*
 * WooCommerce Store API cart -> the shape the storefront renders.
 *
 * Every figure comes from WooCommerce. Store API amounts are integer strings in
 * the currency's minor unit ("5599" = $55.99); nothing here re-computes a
 * price, it only converts units.
 */

function toMajor(value, minorUnit = 2) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  return number / 10 ** minorUnit;
}

function slugFromPermalink(permalink = "") {
  const match = String(permalink).match(/\/product\/([^/?#]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

function variantLabel(item) {
  const values = (item.variation || [])
    .map((row) => row?.value)
    .filter(Boolean)
    .map((value) =>
      decodeText(value).replace(
        /(\d+(?:\.\d+)?)\s*(mg|ml|mcg|iu)\b/gi,
        (_, amount, unit) => `${amount}${unit.toLowerCase()}`,
      ),
    );
  return values.join(" / ");
}

// The automatic gift at $150 / $250. WordPress adds it, keeps it at exactly one
// and puts it back if removed. Bac Water is excluded from the BOGO, so a free
// one in the cart can only be that gift.
const GIFT_SLUG = "bw";

export const EMPTY_CART = Object.freeze({
  items: [],
  itemCount: 0,
  subtotal: 0,
  discount: 0,
  shipping: null,
  tax: 0,
  total: 0,
  fees: [],
  coupons: [],
  needsShipping: true,
  currency: "USD",
  // null: WooCommerce has not been asked yet.
  kitOffers: null,
  kits: [],
  // null: this shopper has no gift ladder.
  giftLadder: null,
});

/* WordPress decides who sees the ladder, what counts and which gifts there are. */
function normalizeLadder(data) {
  if (data?.active !== true || !Array.isArray(data.tiers)) return null;
  return {
    spend: Number(data.spend) || 0,
    tiers: data.tiers.map((tier) => ({
      min: Number(tier.min),
      chosen: Number(tier.chosen) || null,
      gifts: (tier.gifts || []).map(Number),
    })),
  };
}

export function normalizeCart(cart) {
  if (!cart || typeof cart !== "object") return { ...EMPTY_CART };

  const totals = cart.totals || {};
  const minor = Number.isInteger(totals.currency_minor_unit) ? totals.currency_minor_unit : 2;
  const amount = (value) => toMajor(value, minor);

  const items = (cart.items || []).map((item) => {
    const itemMinor = Number.isInteger(item.prices?.currency_minor_unit)
      ? item.prices.currency_minor_unit
      : minor;
    const unitPrice = toMajor(item.prices?.price, itemMinor);
    const regular = toMajor(item.prices?.regular_price, itemMinor);
    const maximum = Number(item.quantity_limits?.maximum);
    const quantity = Number(item.quantity) || 0;
    const lineSubtotal = toMajor(item.totals?.line_subtotal, itemMinor);
    const lineTotal = toMajor(item.totals?.line_total, itemMinor) ?? 0;
    // What the line would cost without WooCommerce's offer (BOGO re-prices
    // the free unit to 0, so the regular price is the honest "was").
    const was = Math.max(lineSubtotal ?? 0, regular != null ? regular * quantity : 0);
    const wasTotal = was > lineTotal + 0.004 ? Math.round(was * 100) / 100 : null;
    const slug = slugFromPermalink(item.permalink);
    const label = variantLabel(item);

    const free = lineTotal === 0 && wasTotal != null;
    // From the "Voltera Kit & Bundle Offers" plugin: which kit a line belongs to.
    const kitData = item.extensions?.["voltera-kit"] || {};
    // The gift ladder level (in dollars) a free gift was chosen at.
    const giftTier = Number(item.extensions?.["voltera-gift-ladder"]?.tier) || null;

    return {
      key: item.key,
      id: item.id,
      productId: String(item.id),
      slug,
      name: decodeText(item.name),
      variantLabel: label,
      image: item.images?.[0]?.thumbnail || item.images?.[0]?.src || null,
      quantity,
      unitPrice,
      regularPrice: regular != null && unitPrice != null && regular > unitPrice ? regular : null,
      lineSubtotal,
      lineTotal,
      wasTotal,
      free,
      gift: giftTier != null || (free && slug === GIFT_SLUG),
      giftTier,
      kit: typeof kitData.kit === "string" && kitData.kit ? kitData.kit : null,
      kitGift: kitData.gift === true,
      // The shop price before a kit or bundle discount.
      basePrice: kitData.percent > 0 && Number(kitData.base) > 0 ? Number(kitData.base) : null,
      maxStock: Number.isFinite(maximum) && maximum > 0 ? maximum : null,
      editable: item.quantity_limits?.editable !== false,
    };
  });

  // A free line whose product is also in the cart at full price was added by
  // the "buy 1 get the same 1 free" offer. WooCommerce sets its quantity from
  // the paid line, so it has no controls of its own. (A free line with no paid
  // twin is the shopper's own item, made free by the mix-and-match offer.)
  for (const item of items) {
    item.autoFree =
      item.free &&
      !item.gift &&
      items.some((other) => other.id === item.id && !other.free && other.lineTotal > 0);
  }

  return {
    items,
    itemCount: Number(cart.items_count) || items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: amount(totals.total_items) ?? 0,
    discount: amount(totals.total_discount) ?? 0,
    shipping: amount(totals.total_shipping),
    tax: amount(totals.total_tax) ?? 0,
    total: amount(totals.total_price) ?? 0,
    // Fees WooCommerce adds (e.g. Shipping Protection) — shown, never guessed.
    fees: (cart.fees || [])
      .map((fee) => ({
        key: fee.key || fee.name,
        name: decodeText(fee.name || "Fee"),
        amount: toMajor(fee.totals?.total, minor) ?? 0,
      }))
      .filter((fee) => fee.amount !== 0),
    coupons: (cart.coupons || []).map((coupon) => ({
      code: coupon.code,
      discount: toMajor(coupon.totals?.total_discount, minor) ?? 0,
    })),
    needsShipping: cart.needs_shipping !== false,
    kitOffers: cart.extensions?.["voltera-kit"]?.active === true,
    kits: (cart.extensions?.["voltera-kit"]?.kits || []).map((kit) => ({
      id: String(kit.id),
      size: Number(kit.size),
      percent: Number(kit.percent),
    })),
    giftLadder: normalizeLadder(cart.extensions?.["voltera-gift-ladder"]),
    currency: totals.currency_code || "USD",
  };
}
