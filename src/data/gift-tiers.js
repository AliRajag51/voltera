/*
 * The gift ladder's levels and gifts (WooCommerce product or variation IDs), for
 * showing the offer. WordPress decides what a shopper really gets: keep this the
 * same as TIERS in voltera-commerce/modules/gift-ladder.php.
 */
export const GIFT_TIERS = [
  [100, [844, 866, 4581, 3620, 1738, 4583, 4580]],
  [200, [3645, 3624, 865, 874, 836, 1734]],
  [300, [838, 903, 4579, 1124, 2133, 881]], // 903: VLS-3RT 10mg in place of the 20mg (client, 2026-12-31)
  [500, [2736, 2134, 907, 876, 4579, 1204]],
];

/** A gift's name with its strength. Many names already say it: "Semax 10MG". */
export function giftName(product, variant) {
  const strength = /\d\s*(mg|ml)\b/i.test(product.name) ? "" : variant.label;
  return [
    product.name,
    strength !== "Standard" && strength,
    product.form === "sprays" && !/spray/i.test(product.name) && "Spray",
  ]
    .filter(Boolean)
    .join(" ");
}
