// Products filed under a WooCommerce category that does not describe their
// actual form. They stay in that category (shop filters, related products);
// only the product page's labels show what the product really is.
const FORM_OVERRIDES = {
  "b-12-10mg": { label: "10ml Liquid Solution", form: "10ml Liquid Solution" },
};

/** The product page's category label: the real form when it differs from the category. */
export function categoryLabel(product) {
  return FORM_OVERRIDES[product?.slug]?.label || product?.category || null;
}

/** The "Form" row, or null to use the category's default form. */
export function formOverride(product) {
  return FORM_OVERRIDES[product?.slug]?.form || null;
}
