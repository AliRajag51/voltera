// Switches the Bundle & Save section on or off everywhere. These prices are only
// shown here: the same 10% and 15% must exist in WooCommerce, which is what
// charges the customer. They do not yet, so the section stays hidden. Set this
// to true once they do.
export const BUNDLES_ENABLED = false;

export const PACK_OPTIONS = [
  {
    quantity: 5,
    label: "5–9 Vials",
    discountPercent: 10,
  },
  {
    quantity: 10,
    label: "10+ Vials",
    discountPercent: 15,
  },
];

/** The bundle tier a quantity falls in, or null below the first one. */
export const getPackTier = (quantity) =>
  BUNDLES_ENABLED
    ? PACK_OPTIONS.findLast((pack) => quantity >= pack.quantity) || null
    : null;

export const getDiscountPercent = (quantity) =>
  getPackTier(quantity)?.discountPercent ?? 0;

export const getPackPrice = (
  unitPrice,
  quantity,
  discountPercent = getDiscountPercent(quantity),
) => Math.round(unitPrice * quantity * (1 - discountPercent / 100) * 100) / 100;

export const formatMoney = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);
