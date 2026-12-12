// Bundle & Save. WooCommerce charges these prices (the "Voltera Kit & Bundle
// Offers" plugin); the section shows only for a shopper who gets them, which is
// `kitOffers` from the cart. The quantities and percentages match the plugin's.
export const PACK_OPTIONS = [
  {
    quantity: 5,
    range: "5–9",
    discountPercent: 10,
  },
  {
    quantity: 10,
    range: "10+",
    discountPercent: 15,
  },
];

// The picture on the bundle cards (all 444 x 916), what one of the product is
// called there, and what it comes in. A product listed by its own slug uses
// that; the rest use their category's.
const VIAL = { image: "/pngs/vials/vls-3rt.png", unit: "Vial", container: "Sealed glass vial" };
const spray = (image) => ({ image, unit: "Spray", container: "Spray bottle" });
const syringe = (image) => ({ image, unit: "Syringe", container: "Syringe" });
const SERUM = {
  image: "/pngs/vials/bundle-serum.png",
  unit: "Bottle",
  container: "Dropper bottle",
};

const PACKAGES = {
  "ghk-cu-spiral-syringe-serum": syringe("/pngs/vials/bundle-ghk-syringe.png"),
  "pdrn-spiral-syringe-serum": syringe("/pngs/vials/bundle-pdrn-syringe.png"),
  "pdrn-peptide-eye-serum": {
    image: "/pngs/vials/bundle-pdrn-eye-serum.png",
    unit: "Tube",
    container: "Tube with applicator tip",
  },
  "copper-peptide-tallow-lip-balm": {
    image: "/pngs/vials/bundle-balm.png",
    unit: "Balm",
    container: "Balm stick",
  },
  "mt-2-10ml": spray("/pngs/vials/bundle-spray-mt2.png"),
  "na-semax-amidate-10ml": spray("/pngs/vials/bundle-spray-semax.png"),
  "sleep-rem": spray("/pngs/vials/bundle-spray-sleep.png"),
};

const PACKAGES_BY_FORM = {
  lyophilized: VIAL,
  sprays: spray("/pngs/vials/bundle-spray.png"),
  "complex-elixirs": SERUM,
};

export const getPackage = (product) =>
  PACKAGES[product?.slug] || PACKAGES_BY_FORM[product?.form] || VIAL;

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
