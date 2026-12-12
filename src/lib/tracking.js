/*
 * Third-party IDs, the same ones volterasciences.com uses (read from its GTM
 * Kit, Code Snippets "Meta Pixel" and Tawk.to settings). All are public IDs.
 */
export const GTM_ID = "GTM-NBVG9M6R";

/* Google Analytics 4, the "Voltera Sciences Website" stream. The GTM container
   above only carries Google Ads, so GA4 is loaded on its own; WordPress loads
   the same ID, and both share the volterasciences.com cookie. */
export const GA4_ID = "G-R10Y5TN409";

export const META_PIXEL_IDS = [
  "1701874717582203",
  "1892771872087858",
  "28354230654258627",
  "1427026312946803",
  "1690111746058495",
];

export const TAWK = {
  propertyId: "6a20a1704a36f41c2edefc6c",
  widgetId: "1jq7nd9er",
};

/* Safe no-ops when a script is blocked or not loaded yet. */
function dataLayerPush(event) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(event);
}

function gtag(...args) {
  if (typeof window !== "undefined" && typeof window.gtag === "function") {
    window.gtag(...args);
  }
}

function pixel(...args) {
  if (typeof window !== "undefined" && typeof window.fbq === "function") {
    window.fbq(...args);
  }
}

export function trackPageView(path) {
  dataLayerPush({ event: "page_view", page_path: path });
  pixel("track", "PageView");
}

/** GA4-style add_to_cart for GTM, and the Pixel's AddToCart. */
export function trackAddToCart({ product, variant, quantity }) {
  const price = Number(variant?.price ?? 0) || 0;
  const value = Math.round(price * quantity * 100) / 100;
  const item = {
    item_id: String(variant?.id ?? product?.id ?? ""),
    item_name: product?.name || "",
    item_variant: variant?.label || "",
    item_category: product?.category || "",
    price,
    quantity,
  };

  dataLayerPush({ ecommerce: null });
  dataLayerPush({ event: "add_to_cart", ecommerce: { currency: "USD", value, items: [item] } });
  gtag("event", "add_to_cart", { currency: "USD", value, items: [item] });
  pixel("track", "AddToCart", {
    content_ids: [item.item_id],
    content_name: item.item_name,
    content_type: "product",
    value,
    currency: "USD",
  });
}
