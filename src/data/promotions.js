export const promotions = [];

export const getActivePromotions = () => {
  const now = Date.now();

  return promotions.filter((promotion) => {
    if (promotion.active !== true) return false;

    if (promotion.startsAt && now < new Date(promotion.startsAt).getTime()) {
      return false;
    }

    if (promotion.endsAt && now >= new Date(promotion.endsAt).getTime()) {
      return false;
    }

    return true;
  });
};
