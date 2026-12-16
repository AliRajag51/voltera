export const isVariantOnSale = (variant) => {
  if (variant?.price == null || variant?.compareAt == null) {
    return false;
  }

  const price = Number(variant.price);
  const regularPrice = Number(variant.compareAt);

  return (
    Number.isFinite(price) &&
    Number.isFinite(regularPrice) &&
    price >= 0 &&
    regularPrice > price
  );
};

export const isProductOnSale = (product) =>
  product.variants?.some(isVariantOnSale) ?? false;

export const getDiscountPercentage = (variant) => {
  if (!isVariantOnSale(variant)) return 0;

  const percent =
    ((Number(variant.compareAt) - Number(variant.price)) / Number(variant.compareAt)) * 100;
  // A Daily Drop is rounded as the client advertises it.
  return variant.dailyDrop ? Math.round(percent) : Math.floor(percent);
};

export const getProductMaxDiscount = (product) =>
  Math.max(0, ...(product.variants ?? []).map(getDiscountPercentage));
