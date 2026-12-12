// Skin care products have no certificates of analysis, so the site shows no
// COA, purity or testing claims for them.
// Everything in Complex / Elixirs counts; skin care filed under another
// category is listed by slug.
const SKIN_CARE_SLUGS = new Set(["ghk-cu-ahk-cu-hair-density-spray"]);

export function isSkinCare(product) {
  if (!product) return false;
  return (
    product.form === "complex-elixirs" ||
    (product.categories || []).some((c) => c?.slug === "complex-elixirs") ||
    SKIN_CARE_SLUGS.has(product.slug)
  );
}
