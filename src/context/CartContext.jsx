"use client";

import { trackAddToCart } from "@/lib/tracking";
import { useCatalog } from "@/context/CatalogContext";
import { KIT_OFFERS_ENABLED } from "@/data/kit";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

/*
 * The cart is WooCommerce's. This context only mirrors it: every change goes
 * to /api/cart, which talks to the Store API with an httpOnly Cart-Token, and
 * the answer that comes back replaces local state. Nothing here computes a
 * price — WooCommerce applies sale prices, BOGO and discount rules, and its
 * totals are the only ones shown.
 *
 * WooCommerce takes seconds to answer, so a change is shown at once and marked
 * `pending`: the line and its quantity appear straight away, its price reads
 * "Updating…" until WooCommerce's own figure arrives, and a refused change
 * simply disappears again.
 *
 * The public API (addItem, addKit, removeItem, updateQuantity, clearCart, the
 * drawer controls and the free-shipping figures) is unchanged, so the
 * components that used the old browser-only cart keep working.
 */

const CartContext = createContext(null);

export const CART_SETTINGS = {
  currency: "USD",
  // Default only; the live figure comes from WooCommerce's shipping zones.
  freeShippingThreshold: 150,
};

export function formatCartMoney(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: CART_SETTINGS.currency,
  }).format(Number(value) || 0);
}

const EMPTY = {
  items: [],
  itemCount: 0,
  subtotal: 0,
  discount: 0,
  shipping: null,
  tax: 0,
  total: 0,
  fees: [],
  coupons: [],
  kitOffers: null,
  kits: [],
};

// How long to wait for more clicks on +/- before sending one update.
const QUANTITY_PAUSE_MS = 400;
// Returning to the tab re-reads the cart at most this often.
const REFRESH_EVERY_MS = 15_000;

const isPendingKey = (key) => String(key).startsWith("pending-");

/** WooCommerce's lines with the changes it has not answered yet laid on top. */
function withPending(items, adds, edits) {
  const view = [];
  for (const item of items) {
    const wanted = edits[item.key];
    if (wanted === 0) continue;
    view.push(
      wanted != null && wanted !== item.quantity
        ? { ...item, quantity: wanted, pending: true }
        : item,
    );
  }
  for (const add of adds) {
    const at = view.findIndex((item) => item.id === add.id && !item.free && !item.kit);
    if (at >= 0) {
      view[at] = { ...view[at], quantity: view[at].quantity + add.quantity, pending: true };
    } else {
      view.push(add);
    }
  }
  // What is being taken out takes its free match along, and gifts never stay
  // in a cart with nothing paid for.
  const paid = new Set(view.filter((item) => !item.free).map((item) => item.id));
  if (!paid.size) return [];
  return view.filter((item) => !item.autoFree || paid.has(item.id));
}

async function cartRequest(body) {
  const res = await fetch("/api/cart", {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    credentials: "same-origin",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data?.error || "Your cart could not be updated.");
    error.cart = data?.cart || null;
    error.code = data?.code || "";
    error.status = res.status;
    throw error;
  }
  return data.cart || EMPTY;
}

export function CartProvider({ children }) {
  const { signedIn } = useCatalog();
  const [cart, setCart] = useState(EMPTY);
  const [isOpen, setIsOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [pending, setPending] = useState(0);
  const [error, setError] = useState("");
  const [threshold, setThreshold] = useState(CART_SETTINGS.freeShippingThreshold);
  // Changes shown before WooCommerce has answered.
  const [adds, setAdds] = useState([]);
  const [edits, setEdits] = useState({});
  const nextAdd = useRef(0);
  const timers = useRef({});
  // Lets a slow read notice that a write happened meanwhile, and be ignored.
  const activity = useRef(0);
  const writing = useRef(0);
  const lastRefresh = useRef(0);

  // Serialise writes so two quick clicks cannot race each other's token.
  const queue = useRef(Promise.resolve());

  const run = useCallback((body) => {
    activity.current += 1;
    writing.current += 1;
    const task = queue.current.then(async () => {
      setPending((count) => count + 1);
      setError("");
      try {
        const next = await cartRequest(body);
        setCart(next);
        return next;
      } catch (failure) {
        if (failure.cart) setCart(failure.cart);
        else if (!failure.status || failure.status >= 500) {
          // No answer does not mean no change: show what the cart really holds.
          await cartRequest().then(setCart).catch(() => {});
        }
        setError(failure.message);
        throw failure;
      } finally {
        activity.current += 1;
        writing.current -= 1;
        setPending((count) => count - 1);
      }
    });
    queue.current = task.catch(() => {});
    return task;
  }, []);

  const refresh = useCallback(async () => {
    const started = activity.current;
    lastRefresh.current = Date.now();
    try {
      const next = await cartRequest();
      if (activity.current === started && writing.current === 0) setCart(next);
    } catch {
      /* Keep what we have; the next action will retry. */
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    refresh();
    fetch("/api/shipping-rule")
      .then((res) => (res.ok ? res.json() : null))
      .then((rule) => {
        if (rule?.enabled && Number.isFinite(Number(rule.min_amount))) {
          setThreshold(Number(rule.min_amount));
        } else if (rule && rule.enabled === false) {
          setThreshold(null);
        }
      })
      .catch(() => {});
  }, [refresh]);

  // Coming back from WooCommerce checkout (or another tab): re-read the cart.
  useEffect(() => {
    const onFocus = () => {
      if (document.visibilityState !== "visible") return;
      // "focus" and "visibilitychange" both fire for one return to the tab.
      if (writing.current > 0 || Date.now() - lastRefresh.current < REFRESH_EVERY_MS) return;
      refresh();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [refresh]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  /**
   * Add a product. `options.packSize` multiplies the units added; any pack or
   * multi-buy pricing is WooCommerce's to apply.
   */
  const addItem = useCallback(
    async (product, variant, quantity = 1, options = {}) => {
      // As on WordPress: members-only products need an account.
      if (!signedIn && product?.membersOnly) {
        const gate = new URLSearchParams({ catalog: "locked", return_to: "/products/" + product.slug });
        window.location.assign("/?" + gate.toString());
        return null;
      }
      const id = Number(variant?.wooId ?? variant?.id ?? product?.wooId ?? product?.id);
      if (!Number.isSafeInteger(id) || id <= 0) {
        throw new Error("This product cannot be added right now.");
      }
      const pack = Math.max(1, Math.floor(Number(options.packSize) || 1));
      const units = Math.max(1, Math.floor(Number(quantity) || 1)) * pack;
      const price = Number(variant?.price ?? product?.price) || 0;
      const key = "pending-" + (nextAdd.current += 1);
      setAdds((list) => [
        ...list,
        {
          key,
          id,
          productId: String(product?.id ?? id),
          slug: product?.slug || "",
          name: product?.name || "",
          // WooCommerce labels only real variations, so a single-strength product has none.
          variantLabel: variant?.attributes?.length ? variant.label : "",
          image: variant?.image || product?.image || null,
          quantity: units,
          unitPrice: price,
          lineTotal: price * units,
          wasTotal: null,
          free: false,
          maxStock: null,
          pending: true,
        },
      ]);
      if (options.open !== false) setIsOpen(true);

      let next;
      try {
        next = await run({ action: "add", id, quantity: units });
      } finally {
        setAdds((list) => list.filter((add) => add.key !== key));
      }
      try {
        trackAddToCart({ product, variant, quantity: units });
      } catch {
        /* Analytics never affects the cart. */
      }
      return next;
    },
    [run, signedIn],
  );

  // Whether this shopper gets the kit and bundle offers: WooCommerce's word.
  const kitOffers = KIT_OFFERS_ENABLED || cart.kitOffers === true;
  const mayHaveKits = kitOffers || (cart.kitOffers == null && signedIn);

  /**
   * Put a whole kit in the cart, or with `replace` (a kit's ID) change one that
   * is already there. A shopper without the kit offers gets the same products
   * as ordinary items.
   */
  const addKit = useCallback(
    async (selections = [], { size, replace = "" } = {}) => {
      const locked = !signedIn && selections.find((selection) => selection.product?.membersOnly);
      if (locked) {
        const gate = new URLSearchParams({
          catalog: "locked",
          return_to: "/products/" + locked.product.slug,
        });
        window.location.assign("/?" + gate.toString());
        return null;
      }

      if (mayHaveKits) {
        try {
          const next = await run({
            action: "kit",
            op: replace ? "replace" : "add",
            kit: replace,
            size,
            items: selections.map(({ variant, quantity }) => ({
              id: Number(variant?.wooId ?? variant?.id),
              quantity,
            })),
          });
          if (!replace) setIsOpen(true);
          return next;
        } catch (failure) {
          if (replace || failure.code !== "kits_unavailable") throw failure;
          setError("");
        }
      }

      let last = null;
      for (const selection of selections) {
        const product = selection.product || selection;
        const variant = selection.variant || null;
        const quantity = Number(selection.quantity) || 1;
        last = await addItem(product, variant, quantity, { open: false });
      }
      if (last) setIsOpen(true);
      return last;
    },
    [addItem, mayHaveKits, run, signedIn],
  );

  const settleEdit = useCallback((key, quantity) => {
    setEdits((current) => {
      if (current[key] !== quantity) return current; // a newer change took over
      const rest = { ...current };
      delete rest[key];
      return rest;
    });
  }, []);

  // A failure is already in `error`; dropping the edit puts the line back.
  const removeItem = useCallback(
    async (key) => {
      if (isPendingKey(key)) return;
      clearTimeout(timers.current[key]);
      setEdits((current) => ({ ...current, [key]: 0 }));
      await run({ action: "remove", key }).catch(() => {});
      settleEdit(key, 0);
    },
    [run, settleEdit],
  );

  const updateQuantity = useCallback(
    (key, quantity) => {
      if (isPendingKey(key)) return;
      const next = Math.floor(Number(quantity));
      if (!(next >= 1)) {
        removeItem(key);
        return;
      }
      clearTimeout(timers.current[key]);
      setEdits((current) => ({ ...current, [key]: next }));
      // Several quick clicks become one request.
      timers.current[key] = setTimeout(async () => {
        await run({ action: "update", key, quantity: next }).catch(() => {});
        settleEdit(key, next);
      }, QUANTITY_PAUSE_MS);
    },
    [run, removeItem, settleEdit],
  );

  const clearCart = useCallback(() => run({ action: "clear" }), [run]);
  const applyCoupon = useCallback((code) => run({ action: "apply-coupon", code }), [run]);
  const removeCoupon = useCallback((code) => run({ action: "remove-coupon", code }), [run]);

  /** Remove a kit: its items, their free matches and its Bac Water. */
  const removeKit = useCallback(
    async (id) => {
      const keys = cart.items.filter((item) => item.kit === id).map((item) => item.key);
      setEdits((current) => ({
        ...current,
        ...Object.fromEntries(keys.map((key) => [key, 0])),
      }));
      await run({ action: "kit", op: "remove", kit: id }).catch(() => {});
      keys.forEach((key) => settleEdit(key, 0));
    },
    [cart.items, run, settleEdit],
  );

  const value = useMemo(() => {
    const waiting = adds.length > 0 || Object.keys(edits).length > 0;
    const items = waiting ? withPending(cart.items, adds, edits) : cart.items;
    const kits = (cart.kits || [])
      .map((kit) => {
        const lines = items.filter((item) => item.kit === kit.id);
        const paid = lines.filter((item) => !item.free);
        const total = paid.reduce((sum, item) => sum + item.lineTotal, 0);
        const before = paid.reduce(
          (sum, item) =>
            sum + (item.basePrice != null ? item.basePrice * item.quantity : item.lineTotal),
          0,
        );
        return {
          ...kit,
          lines: paid,
          matches: lines.filter((item) => item.free && !item.kitGift),
          gift: lines.find((item) => item.kitGift) || null,
          total,
          savings: Math.max(0, Math.round((before - total) * 100) / 100),
        };
      })
      .filter((kit) => kit.lines.length > 0);
    const inKit = new Set(kits.map((kit) => kit.id));
    const subtotal = Number(cart.subtotal) || 0;
    const hasThreshold = Number.isFinite(threshold) && threshold > 0;
    const remaining = hasThreshold ? Math.max(0, threshold - subtotal) : 0;
    return {
      items,
      kits,
      // Everything that is not part of a kit.
      looseItems: items.filter((item) => !inKit.has(item.kit)),
      kitOffers,
      itemCount: waiting
        ? items.reduce((sum, item) => sum + item.quantity, 0)
        : cart.itemCount,
      subtotal,
      discount: cart.discount,
      shipping: cart.shipping,
      tax: cart.tax,
      total: cart.total,
      fees: cart.fees || [],
      coupons: cart.coupons,

      isOpen,
      hydrated: hydrated || adds.length > 0,
      busy: pending > 0 || waiting,
      error,

      addItem,
      addKit,
      removeItem,
      removeKit,
      updateQuantity,
      clearCart,
      applyCoupon,
      removeCoupon,
      refresh,
      openCart,
      closeCart,

      freeShippingThreshold: hasThreshold ? threshold : null,
      remaining,
      freeShippingProgress: hasThreshold ? Math.min(100, (subtotal / threshold) * 100) : 100,
      qualifiesForFreeShipping: hasThreshold ? remaining <= 0 : false,
      kitSavings: kits.reduce((sum, kit) => sum + kit.savings, 0),
    };
  }, [
    cart,
    adds,
    edits,
    isOpen,
    hydrated,
    pending,
    error,
    threshold,
    kitOffers,
    addItem,
    addKit,
    removeItem,
    removeKit,
    updateQuantity,
    clearCart,
    applyCoupon,
    removeCoupon,
    refresh,
    openCart,
    closeCart,
  ]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside <CartProvider>.");
  return context;
}
