/*
 * The sitewide promotion the storefront advertises. WordPress gives the
 * discount itself (voltera-commerce/modules/gift-ladder.php, "New Year 35% off",
 * a line at checkout after every other offer and coupon); this only says it.
 *
 * New Year 35% off from January 1, 2027, 12:00 AM Pacific, until further notice
 * (client, 2027-01-01). No end date is configured or shown.
 */
export const PROMO_PERCENT = 35;
export const PROMO_NAME = "New Year Sale";
export const PROMO_STARTS_AT = Date.UTC(2027, 0, 1, 8, 0, 0); // 12:00 AM PT

export const promoLive = (now = Date.now()) => now >= PROMO_STARTS_AT;

/** The price after the sitewide percent, to the cent. */
export const promoPrice = (price) => Math.round(Number(price) * (100 - PROMO_PERCENT)) / 100;

/** What each Voltera Gift Rewards level adds besides its gift (Bac Water offer in WordPress). */
export const REWARD_PERKS = {
  150: "3ml Reconstitution Water · free ground shipping",
  250: "10ml Reconstitution Water · free two-day shipping",
  350: "10ml Reconstitution Water · free two-day shipping",
  500: "10ml Reconstitution Water · free two-day shipping",
};
