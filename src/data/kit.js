export const KIT_OPTIONS = [
  {
    id: "half-kit",
    name: "Half Kit",
    size: 5,
    discount: 10,
  },
  {
    id: "full-kit",
    name: "Full Kit",
    size: 10,
    discount: 15,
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
