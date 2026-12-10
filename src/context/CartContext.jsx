"use client";

import { trackAddToCart } from "@/lib/tracking";
import { useCatalog } from "@/context/CatalogContext";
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
};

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

  // Serialise writes so two quick clicks cannot race each other's token.
  const queue = useRef(Promise.resolve());

  const run = useCallback((body) => {
    const task = queue.current.then(async () => {
      setPending((count) => count + 1);
      setError("");
      try {
        const next = await cartRequest(body);
        setCart(next);
        return next;
      } catch (failure) {
        if (failure.cart) setCart(failure.cart);
        setError(failure.message);
        throw failure;
      } finally {
        setPending((count) => count - 1);
      }
    });
    queue.current = task.catch(() => {});
    return task;
  }, []);

  const refresh = useCallback(async () => {
    try {
      setCart(await cartRequest());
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
      if (document.visibilityState === "visible") refresh();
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
      const next = await run({ action: "add", id, quantity: units });
      try {
        trackAddToCart({ product, variant, quantity: units });
      } catch {
        /* Analytics never affects the cart. */
      }
      if (options.open !== false) setIsOpen(true);
      return next;
    },
    [run, signedIn],
  );

  /** Add each selection of a kit. Kit pricing is whatever WooCommerce applies. */
  const addKit = useCallback(
    async (selections = []) => {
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
    [addItem],
  );

  const removeItem = useCallback((key) => run({ action: "remove", key }), [run]);

  const updateQuantity = useCallback(
    (key, quantity) => {
      const next = Math.floor(Number(quantity));
      if (!(next >= 1)) return run({ action: "remove", key });
      return run({ action: "update", key, quantity: next });
    },
    [run],
  );

  const clearCart = useCallback(() => run({ action: "clear" }), [run]);
  const applyCoupon = useCallback((code) => run({ action: "apply-coupon", code }), [run]);
  const removeCoupon = useCallback((code) => run({ action: "remove-coupon", code }), [run]);

  // Kits no longer exist as a separate cart concept; kept for API compatibility.
  const removeKit = useCallback(() => Promise.resolve(cart), [cart]);

  const value = useMemo(() => {
    const subtotal = Number(cart.subtotal) || 0;
    const hasThreshold = Number.isFinite(threshold) && threshold > 0;
    const remaining = hasThreshold ? Math.max(0, threshold - subtotal) : 0;
    return {
      items: cart.items,
      itemCount: cart.itemCount,
      subtotal,
      discount: cart.discount,
      shipping: cart.shipping,
      tax: cart.tax,
      total: cart.total,
      fees: cart.fees || [],
      coupons: cart.coupons,

      isOpen,
      hydrated,
      busy: pending > 0,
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
      kitSavings: 0,
    };
  }, [
    cart,
    isOpen,
    hydrated,
    pending,
    error,
    threshold,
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
