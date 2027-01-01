"use client";

import {
  trackAddKit,
  trackAddToCart,
  trackRemoveFromCart,
  trackViewCart,
} from "@/lib/tracking";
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
 * WooCommerce takes seconds to answer. Until it does, the line being changed is
 * marked `pending` ("Adding…", "Updating…") or `removing` ("Removing…"). A line
 * leaves the cart only when WooCommerce says it has; counts and totals are
 * always WooCommerce's. A refused change simply goes back, with the reason.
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
  giftLadder: null,
};

// How long to wait for more clicks on +/- before sending one update.
const QUANTITY_PAUSE_MS = 400;
// Returning to the tab re-reads the cart at most this often.
const REFRESH_EVERY_MS = 15_000;
// A change that has no answer by then is checked against the real cart.
const ANSWER_WITHIN_MS = 60_000;

const isPendingKey = (key) => String(key).startsWith("pending-");

/** WooCommerce's lines with the changes it has not answered yet laid on top. */
function withPending(items, adds, edits) {
  const view = [];
  for (const item of items) {
    const wanted = edits[item.key];
    view.push(
      wanted === 0
        ? { ...item, pending: true, removing: true }
        : wanted != null && wanted !== item.quantity
          ? { ...item, quantity: wanted, pending: true }
          : item,
    );
  }
  for (const add of adds) {
    const at = view.findIndex(
      (item) => item.id === add.id && !item.free && !item.kit && !item.removing,
    );
    if (at >= 0) {
      view[at] = { ...view[at], quantity: view[at].quantity + add.quantity, pending: true };
    } else {
      view.push(add);
    }
  }
  // What is being taken out takes its free match along.
  const leaving = new Set(view.filter((item) => item.removing).map((item) => item.id));
  const staying = new Set(
    view.filter((item) => !item.free && !item.removing).map((item) => item.id),
  );
  return view.map((item) =>
    item.autoFree && !item.removing && leaving.has(item.id) && !staying.has(item.id)
      ? { ...item, pending: true, removing: true }
      : item,
  );
}

async function cartRequest(body) {
  const res = await fetch("/api/cart", {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    credentials: "same-origin",
    signal: AbortSignal.timeout(ANSWER_WITHIN_MS),
  }).catch(() => {
    throw new Error("The store did not answer. Please check your cart and try again.");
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

/** Analytics never affects the cart. */
function report(send) {
  try {
    send();
  } catch {
    /* ignored */
  }
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Two tabs share one WooCommerce cart, so their changes take turns.
const CART_LOCK = "voltera-cart-write";
const LOCK_PATIENCE_MS = 8_000;

function inTurn(change) {
  return typeof navigator !== "undefined" && navigator.locks?.request
    ? navigator.locks.request(CART_LOCK, change)
    : change();
}

/** Resolves once no other tab is changing the cart, or after a few seconds. */
async function othersDone() {
  if (typeof navigator === "undefined" || !navigator.locks?.request) return;
  await navigator.locks
    .request(CART_LOCK, { signal: AbortSignal.timeout(LOCK_PATIENCE_MS) }, () => {})
    .catch(() => {});
}

/** Does the cart already show what this removal or quantity change asked for? */
function reflects(cart, body) {
  if (body.action === "remove") return !cart.items.some((item) => item.key === body.key);
  if (body.action === "update") {
    return cart.items.some((item) => item.key === body.key && item.quantity === body.quantity);
  }
  if (body.action === "clear") return !cart.items.length;
  if (body.action === "kit" && body.op === "remove") {
    return !cart.items.some((item) => item.kit === body.kit);
  }
  if (body.action === "gift") {
    const tier = cart.giftLadder?.tiers.find((entry) => entry.min === body.tier);
    return Boolean(tier) && (tier.chosen || 0) === body.id;
  }
  return false;
}

// Asking twice to take a line out, to set it to 3 or to choose a level's one gift
// is harmless. Asking twice to add one is not, so an add is never sent again.
const canRepeat = (body) => ["remove", "update", "gift"].includes(body.action);

/**
 * Make one change. When the store does not answer, the change may still have
 * happened: the real cart is read before calling it a failure, and a harmless
 * change is tried once more.
 */
async function change(body) {
  try {
    return await cartRequest(body);
  } catch (failure) {
    if (failure.cart || (failure.status && failure.status < 500)) throw failure;
    await wait(500);
    let real = await cartRequest().catch(() => null);
    if (real && reflects(real, body)) return real;
    if (real && canRepeat(body)) {
      try {
        return await cartRequest(body);
      } catch {
        real = (await cartRequest().catch(() => null)) || real;
        if (reflects(real, body)) return real;
      }
    }
    failure.cart = real;
    throw failure;
  }
}

export function CartProvider({ children }) {
  const { signedIn, isDailyDrop } = useCatalog();
  const [cart, setCart] = useState(EMPTY);
  const [isOpen, setIsOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [pending, setPending] = useState(0);
  const [error, setError] = useState("");
  const [threshold, setThreshold] = useState(CART_SETTINGS.freeShippingThreshold);
  // Changes shown before WooCommerce has answered.
  const [adds, setAdds] = useState([]);
  const [edits, setEdits] = useState({});
  // Gift ladder level => the gift just chosen there (0: taken out).
  const [picks, setPicks] = useState({});
  const latestPick = useRef({});
  const nextAdd = useRef(0);
  const timers = useRef({});
  // Lets a slow read notice that a write happened meanwhile, and be ignored.
  const activity = useRef(0);
  const writing = useRef(0);
  const lastRefresh = useRef(0);

  // Serialise writes so two quick clicks cannot race each other's token.
  const queue = useRef(Promise.resolve());

  // `settle` drops the change's mark in the same update as the answer, so the
  // two are never both counted. A change that `isStale` by its turn is not sent.
  const run = useCallback((body, settle, isStale) => {
    activity.current += 1;
    writing.current += 1;
    setError("");
    const task = queue.current.then(async () => {
      if (isStale?.()) {
        writing.current -= 1;
        return null;
      }
      setPending((count) => count + 1);
      try {
        const next = await inTurn(() => change(body));
        setCart(next);
        settle?.();
        return next;
      } catch (failure) {
        if (failure.cart) setCart(failure.cart);
        settle?.();
        if (isStale?.()) return null; // a newer choice replaces the one refused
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
    lastRefresh.current = Date.now();
    // Never read while a change is on its way, in this tab or another.
    await queue.current;
    await othersDone();
    const started = activity.current;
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

      const next = await run({ action: "add", id, quantity: units }, () =>
        setAdds((list) => list.filter((add) => add.key !== key)),
      );
      report(() => trackAddToCart({ product, variant, quantity: units }));
      return next;
    },
    [run, signedIn],
  );

  // Whether this shopper gets the kit and bundle offers: WooCommerce's word.
  const kitOffers = KIT_OFFERS_ENABLED || cart.kitOffers === true;
  // The kit's own answer is the one that counts, so anyone signed in may ask.
  const mayHaveKits = kitOffers || signedIn;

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
        const request = {
          action: "kit",
          op: replace ? "replace" : "add",
          kit: replace,
          size,
          items: selections.map(({ variant, quantity }) => ({
            id: Number(variant?.wooId ?? variant?.id),
            quantity,
          })),
        };
        const unavailable = (failure) => failure.code === "kits_unavailable";
        try {
          const next = await run(request).catch((failure) => {
            // Refused, so nothing was added: for a shopper who gets kits, ask again.
            if (!kitOffers || !unavailable(failure)) throw failure;
            return run(request);
          });
          if (!replace) {
            setIsOpen(true);
            report(() => {
              const before = new Set((cart.kits || []).map((kit) => kit.id));
              const added = (next.kits || []).find((kit) => !before.has(kit.id));
              if (added) trackAddKit(next.items.filter((item) => item.kit === added.id));
            });
          }
          return next;
        } catch (failure) {
          if (replace || !unavailable(failure)) throw failure;
          if (kitOffers) {
            // Never quietly split a kit into loose items for them.
            const message = "Your kit was not added. Please refresh the page and try again.";
            setError(message);
            throw new Error(message);
          }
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
    [addItem, cart.kits, kitOffers, mayHaveKits, run, signedIn],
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
      const gone = cart.items.filter((item) => item.key === key);
      await run({ action: "remove", key }, () => settleEdit(key, 0))
        .then(() => report(() => trackRemoveFromCart(gone)))
        .catch(() => {});
    },
    [cart.items, run, settleEdit],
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
        await run({ action: "update", key, quantity: next }, () =>
          settleEdit(key, next),
        ).catch(() => {});
      }, QUANTITY_PAUSE_MS);
    },
    [run, removeItem, settleEdit],
  );

  const clearCart = useCallback(async () => {
    const keys = cart.items.map((item) => item.key);
    keys.forEach((key) => clearTimeout(timers.current[key]));
    setEdits(Object.fromEntries(keys.map((key) => [key, 0])));
    await run({ action: "clear" }, () => keys.forEach((key) => settleEdit(key, 0)))
      .then(() => report(() => trackRemoveFromCart(cart.items)))
      .catch(() => {});
  }, [cart.items, run, settleEdit]);
  const applyCoupon = useCallback((code) => run({ action: "apply-coupon", code }), [run]);
  const removeCoupon = useCallback((code) => run({ action: "remove-coupon", code }), [run]);

  /**
   * Choose or change a gift ladder level's free gift; without an `id`, take it
   * out. It shows at once and is saved behind it (client, 2026-12-27); a refused
   * choice goes back. Of several quick choices at a level only the last is sent.
   */
  const chooseGift = useCallback(
    (tier, id = 0) => {
      const pick = {};
      latestPick.current[tier] = pick;
      const isStale = () => latestPick.current[tier] !== pick;
      setPicks((current) => ({ ...current, [tier]: id }));
      return run(
        { action: "gift", tier, id },
        () => {
          if (isStale()) return; // a newer choice took over
          setPicks((current) => {
            const rest = { ...current };
            delete rest[tier];
            return rest;
          });
        },
        isStale,
      );
    },
    [run],
  );

  /** Remove a kit: its items, their free matches and its Bac Water. */
  const removeKit = useCallback(
    async (id) => {
      const keys = cart.items.filter((item) => item.kit === id).map((item) => item.key);
      setEdits((current) => ({
        ...current,
        ...Object.fromEntries(keys.map((key) => [key, 0])),
      }));
      await run({ action: "kit", op: "remove", kit: id }, () =>
        keys.forEach((key) => settleEdit(key, 0)),
      )
        .then(() =>
          report(() => trackRemoveFromCart(cart.items.filter((item) => item.kit === id))),
        )
        .catch(() => {});
    },
    [cart.items, run, settleEdit],
  );

  const value = useMemo(() => {
    const waiting = adds.length > 0 || Object.keys(edits).length > 0;
    // A Daily Drop has its own price: no kit or bundle discount is shown on it.
    const items = (waiting ? withPending(cart.items, adds, edits) : cart.items).map((item) => {
      // A gift that was swapped or taken out is on its way out of the cart.
      if (item.giftTier && item.giftTier in picks && picks[item.giftTier] !== item.id) {
        return { ...item, pending: true, removing: true };
      }
      return !item.free && isDailyDrop(item.id)
        ? { ...item, dailyDrop: true, basePrice: null }
        : item;
    });
    const giftLadder = cart.giftLadder && {
      ...cart.giftLadder,
      tiers: cart.giftLadder.tiers.map((tier) =>
        tier.min in picks ? { ...tier, chosen: picks[tier.min] || null, saving: true } : tier,
      ),
    };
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
          removing: paid.length > 0 && paid.every((item) => item.removing),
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
    // Free shipping is earned on what is paid for the goods: after coupons and
    // other discounts (the negative fees), as WooCommerce counts it. A payment
    // method's discount (Zelle, Cash App, Venmo) never counts against it (client,
    // 2026-12-26), the same rule as checkout-experience.php.
    const isPaymentDiscount = (fee) => /discount for using|payment/i.test(String(fee?.name || ""));
    const discounts = (cart.fees || []).reduce(
      (sum, fee) => sum + (isPaymentDiscount(fee) ? 0 : Math.min(0, fee.amount)),
      0,
    );
    const spend = Math.max(
      0,
      Math.round((subtotal - (Number(cart.discount) || 0) + discounts) * 100) / 100,
    );
    const remaining = hasThreshold
      ? Math.max(0, Math.round((threshold - spend) * 100) / 100)
      : 0;
    return {
      items,
      kits,
      // Everything that is not part of a kit.
      looseItems: items.filter((item) => !inKit.has(item.kit)),
      kitOffers,
      giftLadder: giftLadder || null,
      itemCount: cart.itemCount,
      subtotal,
      discount: cart.discount,
      shipping: cart.shipping,
      tax: cart.tax,
      total: cart.total,
      fees: cart.fees || [],
      coupons: cart.coupons,

      isOpen,
      hydrated: hydrated || adds.length > 0,
      busy: pending > 0 || waiting || Object.keys(picks).length > 0,
      error,

      addItem,
      addKit,
      removeItem,
      removeKit,
      updateQuantity,
      clearCart,
      applyCoupon,
      removeCoupon,
      chooseGift,
      refresh,
      openCart,
      closeCart,

      freeShippingThreshold: hasThreshold ? threshold : null,
      remaining,
      freeShippingProgress: hasThreshold ? Math.min(100, (spend / threshold) * 100) : 100,
      qualifiesForFreeShipping: hasThreshold ? remaining <= 0 : false,
      kitSavings: kits.reduce((sum, kit) => sum + kit.savings, 0),
    };
  }, [
    cart,
    adds,
    edits,
    picks,
    isDailyDrop,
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
    chooseGift,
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

/** Report one cart view each time `visible` turns on, once the cart has settled. */
export function useViewCart(visible) {
  const { items, busy, hydrated } = useCart();
  const reported = useRef(false);
  useEffect(() => {
    if (!visible) {
      reported.current = false;
      return;
    }
    if (reported.current || busy || !hydrated || !items.length) return;
    reported.current = true;
    report(() => trackViewCart(items));
  }, [visible, busy, hydrated, items]);
}
