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

  return Math.floor(
    ((Number(variant.compareAt) - Number(variant.price)) /
      Number(variant.compareAt)) *
      100,
  );
};

export const getProductMaxDiscount = (product) =>
  Math.max(0, ...(product.variants ?? []).map(getDiscountPercentage));
