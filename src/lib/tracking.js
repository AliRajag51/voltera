/*
 * Third-party IDs, the same ones volterasciences.com uses (read from its GTM
 * Kit, Code Snippets "Meta Pixel" and Tawk.to settings). All are public IDs.
 */
export const GTM_ID = "GTM-NBVG9M6R";

/* The ads agency's own container, loaded from their tagging server (Stape). It
   only listens for the "_stape" events below, so it runs beside GTM_ID. */
export const STAPE_GTM_ID = "GTM-WKF6DRDM";
export const STAPE_URL = "https://bhs.volterasciences.com";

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

const roundMoney = (value) => Math.round((Number(value) || 0) * 100) / 100;

function eventId() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2);
}

/**
 * An ecommerce event for the agency's container. Their triggers need the
 * "_stape" suffix, which also keeps GTM_ID's Ads and GA4 tags from firing.
 * begin_checkout onwards happens on the WooCommerce checkout, not here.
 */
function stapeEvent(name, items, value) {
  dataLayerPush({ ecommerce: null });
  dataLayerPush({
    event: name + "_stape",
    event_id: eventId(),
    ecommerce: { currency: "USD", value: roundMoney(value), items },
  });
}

/** Cart lines (from /api/cart) as ecommerce items; free gifts are left out. */
function sendCartLines(name, lines) {
  const paid = lines.filter((line) => !line.free);
  if (!paid.length) return;
  stapeEvent(
    name,
    paid.map((line) => ({
      item_id: String(line.id ?? ""),
      item_name: line.name || "",
      item_variant: line.variantLabel || "",
      price: roundMoney(line.lineTotal / (line.quantity || 1)),
      quantity: line.quantity,
    })),
    paid.reduce((sum, line) => sum + (Number(line.lineTotal) || 0), 0),
  );
}

export const trackViewCart = (lines) => sendCartLines("view_cart", lines);
export const trackRemoveFromCart = (lines) => sendCartLines("remove_from_cart", lines);
export const trackAddKit = (lines) => sendCartLines("add_to_cart", lines);

function pixel(...args) {
  if (typeof window !== "undefined" && typeof window.fbq === "function") {
    window.fbq(...args);
  }
}

/**
 * A new account: GA4's sign_up and the Pixel's CompleteRegistration.
 * The account page reloads right after registering, which used to drop these
 * hits (31 accounts on 17 Dec, 19 sign_ups in GA4). The promise resolves once
 * GA4 has sent the hit, or after maxWait if it is blocked or slow, so the
 * caller can wait before leaving the page.
 */
export function trackSignUp({ maxWait = 1200 } = {}) {
  dataLayerPush({ event: "sign_up", method: "email" });
  pixel("track", "CompleteRegistration");
  if (typeof window === "undefined" || typeof window.gtag !== "function") {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const timer = window.setTimeout(resolve, maxWait);
    window.gtag("event", "sign_up", {
      method: "email",
      transport_type: "beacon",
      event_callback: () => {
        window.clearTimeout(timer);
        resolve();
      },
      event_timeout: maxWait,
    });
  });
}

export function trackPageView(path) {
  dataLayerPush({ event: "page_view", page_path: path });
  pixel("track", "PageView");
}

/**
 * view_item for GTM, once per product page view. GTM's GA4 tag sends it to
 * GA4 for the product reports; no Google Ads tag listens for it. The agency
 * gets its own copy.
 */
export function trackViewItem({ product, variant }) {
  const price = Number(variant?.price ?? 0) || 0;
  const item = {
    item_id: String(variant?.id ?? product?.id ?? ""),
    item_name: product?.name || "",
    item_variant: variant?.label || "",
    item_category: product?.category || "",
    price,
    quantity: 1,
  };
  dataLayerPush({ ecommerce: null });
  dataLayerPush({ event: "view_item", ecommerce: { currency: "USD", value: price, items: [item] } });
  stapeEvent("view_item", [{ ...item, item_brand: "Voltera Sciences" }], price);
}

/**
 * add_to_cart for GTM (its Google Ads tag) and the Pixel's AddToCart.
 * Sent once only: a second gtag("event", "add_to_cart") made GTM fire the
 * Ads tag twice. GTM also forwards it to GA4.
 */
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
  stapeEvent("add_to_cart", [item], value);
  pixel("track", "AddToCart", {
    content_ids: [item.item_id],
    content_name: item.item_name,
    content_type: "product",
    value,
    currency: "USD",
  });
}

/**
 * Blog events for GA4 (sent straight to the GA4 tag, since GTM_ID only carries
 * Ads): "view_article" when an article opens, and GA4's recommended "share"
 * when a reader shares one. Page views are already sent for every page.
 */
export function trackBlogEvent(name, params = {}) {
  if (typeof window === "undefined") return;
  if (typeof window.gtag === "function") window.gtag("event", name, params);
}
