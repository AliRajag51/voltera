// Bundle & Save. WooCommerce charges these prices (the "Voltera Kit & Bundle
// Offers" plugin); the section shows only for a shopper who gets them, which is
// `kitOffers` from the cart. The quantities and percentages match the plugin's.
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

// The picture on the bundle cards, one per category, all 444 x 916.
const PACK_IMAGES = {
  lyophilized: "/pngs/vials/vls-3rt.png",
  sprays: "/pngs/vials/bundle-spray.png",
  "complex-elixirs": "/pngs/vials/bundle-serum.png",
};

export const getPackImage = (form) => PACK_IMAGES[form] || PACK_IMAGES.lyophilized;

/** The bundle tier a quantity falls in, or null below the first one. */
export const getPackTier = (quantity, active) =>
  active ? PACK_OPTIONS.findLast((pack) => quantity >= pack.quantity) || null : null;

export const getPackPrice = (
  unitPrice,
  quantity,
  discountPercent = 0,
  // Rounded per item, as WooCommerce does.
) => Math.round(Math.round(unitPrice * (1 - discountPercent / 100) * 100) * quantity) / 100;

export const formatMoney = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);
