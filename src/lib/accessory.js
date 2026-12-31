/*
 * Research gear that is not a compound, such as the 3D-printed supply case
 * (client, 2026-12-31). Its page has no purity, COA, testing or chemical
 * record; it shows what the item holds and its size, and its options are
 * colours, not strengths. Never part of the BOGO: it is a research supply.
 */
export const SUPPLY_CASE_SLUG = "voltera-supply-case";

const ACCESSORY_SLUGS = new Set([SUPPLY_CASE_SLUG]);

export function isAccessory(product) {
  return Boolean(product) && ACCESSORY_SLUGS.has(product.slug);
}

/** What the page says about each accessory, in our own words. */
export const ACCESSORY_DETAILS = {
  [SUPPLY_CASE_SLUG]: {
    title: "Built to carry your research supplies",
    points: [
      ["Eight 3 ml slots", "Each vial sits upright in its own slot."],
      ["Three 10 ml slots", "Room for larger vials, such as Reconstitution Water."],
      ["Two open compartments", "For caps, labels and anything else that travels with them."],
      ["Clip-shut lid", "Stays closed in a bag or a drawer, so nothing rolls around loose."],
      ["7.5 × 4.5 × 2.5 in closed", "19 × 11.4 × 6.4 cm, about the size of a paperback."],
      ["Limited run", "3D-printed in small batches. When a colour sells out, it returns with the next batch."],
    ],
  },
};
