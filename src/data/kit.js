// The kit's 10% / 15% off and free 10ml Bac Water must exist in WooCommerce,
// which is what charges the customer. They do not yet, so the kit builder shows
// ordinary prices and only the BOGO. Set this to true once they do.
export const KIT_OFFERS_ENABLED = false;

export const KIT_OPTIONS = [
  {
    id: "half-kit",
    name: "Half Kit",
    size: 5,
    discount: KIT_OFFERS_ENABLED ? 10 : 0,
  },
  {
    id: "full-kit",
    name: "Full Kit",
    size: 10,
    discount: KIT_OFFERS_ENABLED ? 15 : 0,
    badge: "Best Value",
  },
];

export const MAX_PER_PRODUCT = 5;

// Add product slugs here to exclude them from the kit builder.
// WooCommerce slugs excluded from the kit builder (supplies).
export const EXCLUDED_KIT_PRODUCTS = ["acetic-acid-10ml", "bw", "bw-h-30ml"];

export const formatKitPrice = (price) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(price);
