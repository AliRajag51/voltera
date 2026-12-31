// The kit's 10% / 15% off, its free 10ml Bac Water and Bundle & Save are given by
// WooCommerce (the "Voltera Kit & Bundle Offers" plugin). Open to every customer
// since the launch; the plugin has the final word on every cart.
// Set this to false if the plugin is ever limited to administrators again.
export const KIT_OFFERS_ENABLED = true;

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
export const EXCLUDED_KIT_PRODUCTS = ["acetic-acid-10ml", "bw", "bw-h-30ml", "voltera-supply-case"];

export const formatKitPrice = (price) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(price);
