/*
 * Products the client marks "Limited supply remaining" (2026-12-24: VLS-3RT,
 * Tesamorelin, KLOW), to nudge carts along. A label only: stock and prices
 * are WooCommerce's. Add or remove slugs here.
 */
const LIMITED_SUPPLY = new Set(["vls-3rt", "tesamorelin-10mg", "klow-80mg", "voltera-supply-case"]); // supply case: limited run (2026-12-31)

export const isLimitedSupply = (slug) => LIMITED_SUPPLY.has(String(slug || ""));
