// Background-removed vial renders in /public/pngs/vials.
// Keyed by artwork name and by the matching WooCommerce product slug.
export const CUTOUTS = {
  // artwork names (hero, gate, CTA)
  "vls-3rt": "/pngs/vials/vls-3rt.png",
  "vls-2trz": "/pngs/vials/vls-2trz.png",
  "ghk-cu": "/pngs/vials/ghk-cu.png",
  tesamorelin: "/pngs/vials/tesamorelin.png",
  "vls-1sm": "/pngs/vials/vls-1sm.png",
  // WooCommerce slugs
  "vls-3rt-elora": "/pngs/vials/vls-3rt-elora.png",
  "vls-2-trz": "/pngs/vials/vls-2trz.png",
  "tesamorelin-10mg": "/pngs/vials/tesamorelin.png",
};

// A product with no cutout uses its own photo — never another product's vial.
export const getCutout = (slug, fallback) =>
  CUTOUTS[slug] ?? fallback ?? CUTOUTS["vls-3rt"];

/** True when a transparent cutout exists (otherwise the product photo is used). */
export const hasCutout = (slug) => Boolean(CUTOUTS[slug]);
