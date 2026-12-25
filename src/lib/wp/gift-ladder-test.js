import "server-only";
import { cookies } from "next/headers";
import { GIFT_TIERS } from "@/data/gift-tiers";
import { adminAccess } from "./admin";
import { getCatalog } from "./catalog";

/*
 * Local testing only: the gift ladder and the 10% off on this computer, without
 * the WordPress module (voltera-commerce/modules/gift-ladder.php). It lays the
 * same rules over the real cart. They exist only on this screen: they are not
 * in the WooCommerce cart and do not reach the checkout.
 *
 * GIFT_LADDER_TEST in .env.local: "admins" (signed-in administrators only, as
 * it will be on the live site) or "open" (anyone, to work on the design).
 * Ignored on Vercel, so it can never reach the live site.
 */
const MODE = process.env.VERCEL ? "" : process.env.GIFT_LADDER_TEST || "";
export const ladderTestOn = MODE === "admins" || MODE === "open";

const TIERS = Object.fromEntries(GIFT_TIERS);

const cents = (value) => Math.round(value * 100) / 100;

async function heldChoices() {
  try {
    const held = JSON.parse((await cookies()).get("gift_ladder_test")?.value || "{}");
    return held && typeof held === "object" ? held : {};
  } catch {
    return {};
  }
}

function lay(before, catalog, choices) {
  const goods = before.items.reduce((sum, item) => sum + item.lineTotal, 0);
  const off = cents(goods * 0.1);
  const cart = {
    ...before,
    total: cents(before.total - off),
    fees: [...before.fees, { key: "test-10-off", name: "Christmas 10% off", amount: -off }],
  };
  const byId = new Map(
    catalog.flatMap((product) =>
      product.variants.map((variant) => [variant.wooId, { product, variant }]),
    ),
  );
  const spend = Math.max(
    0,
    cents(
      cart.items.reduce((sum, item) => sum + item.lineTotal, 0) +
        cart.fees.reduce((sum, fee) => sum + Math.min(0, fee.amount), 0),
    ),
  );
  const tiers = Object.entries(TIERS).map(([min, ids]) => {
    const gifts = ids.filter((id) => byId.get(id)?.variant.available);
    const wanted = Number(choices[min]);
    return {
      min: Number(min),
      gifts,
      chosen: spend >= Number(min) && gifts.includes(wanted) ? wanted : null,
    };
  });
  const lines = tiers
    .filter((tier) => tier.chosen)
    .map((tier) => {
      const { product, variant } = byId.get(tier.chosen);
      return {
        key: `test-gift-${tier.min}`,
        id: tier.chosen,
        productId: String(tier.chosen),
        slug: product.slug,
        name: product.name,
        variantLabel: product.type === "variable" ? variant.label : "",
        image: variant.image,
        quantity: 1,
        unitPrice: 0,
        regularPrice: variant.price,
        lineSubtotal: 0,
        lineTotal: 0,
        wasTotal: variant.price,
        free: true,
        gift: true,
        giftTier: tier.min,
        kit: null,
        kitGift: false,
        basePrice: null,
        maxStock: 1,
        editable: false,
        autoFree: false,
      };
    });
  return {
    ...cart,
    items: [...cart.items, ...lines],
    itemCount: cart.itemCount + lines.length,
    giftLadder: { spend, tiers },
  };
}

/** Whether this visitor may see the test. */
export async function allowed() {
  return MODE === "open" || (await adminAccess()) === "admin";
}

export async function withTestLadder(cart) {
  try {
    if (!cart.items.length || !(await allowed())) return cart;
    return lay(cart, await getCatalog(), await heldChoices());
  } catch {
    return cart;
  }
}

export async function chooseTestGift(cart, { tier, id }) {
  if (!(await allowed())) return { error: "Free gifts are not available." };
  if (!TIERS[tier]) return { error: "Unknown gift level." };
  const choices = { ...(await heldChoices()), [tier]: id };
  if (!id) delete choices[tier];
  const next = lay(cart, await getCatalog(), choices);
  if (id && next.giftLadder.tiers.find((row) => row.min === tier).chosen !== id) {
    return { error: `Spend $${tier} after discounts to choose this gift.` };
  }
  return { cart: next, choices };
}
