// The kit's 10% / 15% off, its free 10ml Bac Water and Bundle & Save are given by
// WooCommerce (the "Voltera Kit & Bundle Offers" plugin), for now to
// administrators only: their cart says so and the offers appear for them.
// Set this to true when the plugin is opened to every customer.
export const KIT_OFFERS_ENABLED = false;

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

/** The kits, with their discount only for a shopper who really gets it. */
export const getKitOptions = (offersActive) =>
  offersActive ? KIT_OPTIONS : KIT_OPTIONS.map((kit) => ({ ...kit, discount: 0 }));

export const MAX_PER_PRODUCT = 5;

// Add product slugs here to exclude them from the kit builder.
// WooCommerce slugs excluded from the kit builder (supplies).
export const EXCLUDED_KIT_PRODUCTS = ["acetic-acid-10ml", "bw", "bw-h-30ml"];

export const formatKitPrice = (price) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(price);
