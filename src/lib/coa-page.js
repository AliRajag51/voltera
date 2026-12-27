/*
 * The address of a certificate's own page: /coa/<batch>, e.g. /coa/rt10-11032026.
 * Some batch numbers were filed for more than one strength; those also carry the
 * strength, and if that is still not enough the product.
 */
const slugOf = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Every certificate that has a document, with the product and strength it is for. */
export function certificatesOf(products) {
  return products.flatMap((product) =>
    product.variants.flatMap((variant) =>
      (variant.coaRecords || [])
        .filter((record) => record.pdfUrl)
        .map((record) => ({ product, variant, record })),
    ),
  );
}

/** Gives every certificate its `slug`, the same each time and never shared. */
export function nameCertificates(products) {
  const rows = certificatesOf(products);
  const names = ({ product, variant, record }) => {
    const batch = slugOf(record.lot) || slugOf(`${product.slug}-coa`);
    const strength = slugOf(`${batch}-${variant.label}`);
    const full = slugOf(`${strength}-${product.slug}`);
    return [batch, strength, full, slugOf(`${full}-${record.id}`)];
  };
  const all = rows.map(names);
  const uses = new Map();
  for (const list of all) for (const name of new Set(list)) uses.set(name, (uses.get(name) || 0) + 1);
  rows.forEach(({ record }, i) => {
    record.slug = all[i].find((name) => uses.get(name) === 1) || all[i][3];
  });
  return products;
}

/** "99.9" or "99.9%" -> "99.9%". Anything that is not a number stays as filed. */
export function purityText(purity) {
  const text = String(purity ?? "").trim();
  return /^\d+(\.\d+)?$/.test(text) ? `${text}%` : text.replace(/\s+%$/, "%");
}
