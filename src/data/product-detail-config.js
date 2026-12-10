// Bundle & Save is off for launch, at the client's request. Everything is kept:
// set this to true to bring the section back. The 5% and 10% discounts must
// also be created in WooCommerce first, or customers are charged full price.
export const BUNDLES_ENABLED = false;

export const PACK_OPTIONS = [
  {
    quantity: 5,
    label: "5–10 Vials",
    discountPercent: 5,
  },
  {
    quantity: 10,
    label: "10+ Vials",
    discountPercent: 10,
  },
];

export const getDiscountPercent = (quantity) => {
  if (quantity >= 10) return 10;
  if (quantity >= 5) return 5;
  return 0;
};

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
