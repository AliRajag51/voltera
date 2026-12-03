"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { PACK_OPTIONS, getPackPrice } from "@/data/product-detail-config";

import {
  KIT_OPTIONS,
  MAX_PER_PRODUCT,
  EXCLUDED_KIT_PRODUCTS,
} from "@/data/kit";

import { products } from "@/data/products";

const STORAGE_KEY = "100-peptides-cart-v1";
const CartContext = createContext(null);

export const CART_SETTINGS = {
  currency: "USD",
  freeShippingThreshold: 150,
};

export function formatCartMoney(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: CART_SETTINGS.currency,
  }).format(Number(value) || 0);
}

const round = (value) => Math.round(value * 100) / 100;

// ==========================================
// CALCULATE CART ITEM
// ==========================================

function calculateItem(item) {
  const quantity = item.batches.reduce((sum, batch) => sum + batch.count, 0);

  const lineTotal = round(
    item.batches.reduce((sum, batch) => sum + batch.count * batch.unitPrice, 0),
  );

  return {
    ...item,
    quantity,
    lineTotal,
    price: quantity ? lineTotal / quantity : 0,
    packSize: 1,
    discountPercent: 0,
  };
}

// ==========================================
// TOTAL VARIANT QUANTITY
// ==========================================

function getCartVariantQuantity(items, productId, variantId) {
  return items
    .filter(
      (item) => item.productId === productId && item.variantId === variantId,
    )
    .reduce((sum, item) => sum + item.quantity, 0);
}

// ==========================================
// MERGE CART ITEMS
// ==========================================

function mergeCartItem(items, incoming) {
  const existing = items.find((item) => item.key === incoming.key);

  if (!existing) {
    return [...items, incoming];
  }

  return items.map((item) =>
    item.key === incoming.key
      ? calculateItem({
          ...item,
          maxStock: incoming.maxStock,
          batches: [...item.batches, ...incoming.batches],
        })
      : item,
  );
}

// ==========================================
// NORMAL PRODUCT / PACK
// ==========================================

function normalizeCartItem(product, variant, quantity = 1, options = {}) {
  if (!product?.id || !variant?.id) {
    throw new Error("A valid product and variant are required.");
  }

  const packSize = Math.max(1, Math.floor(Number(options.packSize) || 1));

  const pack = PACK_OPTIONS.find((item) => item.quantity === packSize);

  if (packSize !== 1 && !pack) {
    throw new Error("Invalid pack selection.");
  }

  const unitPrice = Number(variant.price);

  if (variant.price == null || !Number.isFinite(unitPrice) || unitPrice < 0) {
    throw new Error("A valid product price is required.");
  }

  const stock =
    variant.stock == null ? null : Math.max(0, Number(variant.stock));

  if (variant.inStock === false || stock === 0) {
    throw new Error("This product is out of stock.");
  }

  const packCount = Math.max(1, Math.floor(Number(quantity) || 1));

  const bottleCount = packSize * packCount;

  if (stock != null && bottleCount > stock) {
    throw new Error("Selected quantity exceeds available stock.");
  }

  const discountedPrice =
    getPackPrice(unitPrice, packSize, pack?.discountPercent ?? 0) / packSize;

  return calculateItem({
    key: `${product.id}:${variant.id}`,
    productId: product.id,
    variantId: variant.id,
    name: product.name,
    slug: product.slug,
    image: product.image,
    variantLabel: variant.label,
    unitPrice,
    maxStock: stock,

    batches: [
      {
        count: bottleCount,
        unitPrice: discountedPrice,
      },
    ],
  });
}

// ==========================================
// CONVERT KIT ITEM TO NORMAL PRODUCT
// ==========================================

function convertKitItem(item, quantity = item.quantity) {
  const { kitId, kitName, kitSize, kitDiscount, ...normalItem } = item;

  return calculateItem({
    ...normalItem,
    key: `${item.productId}:${item.variantId}`,

    batches: [
      {
        count: quantity,
        unitPrice: item.unitPrice,
      },
    ],
  });
}

// ==========================================
// BREAK INCOMPLETE KIT
// ==========================================

function breakKit(items, kitId, changedKey, nextQuantity) {
  const kitItems = items.filter((item) => item.kitId === kitId);

  let nextItems = items.filter((item) => item.kitId !== kitId);

  for (const item of kitItems) {
    const quantity = item.key === changedKey ? nextQuantity : item.quantity;

    if (quantity < 1) continue;

    const normalItem = convertKitItem(item, quantity);

    nextItems = mergeCartItem(nextItems, normalItem);
  }

  return nextItems;
}

// ==========================================
// RESTORE SAVED CART
// ==========================================

function restoreCart(saved) {
  const merged = new Map();

  for (const item of saved) {
    if (!item?.productId || !item?.variantId) {
      continue;
    }

    const key = item.kitId
      ? `${item.productId}:${item.variantId}:${item.kitId}`
      : `${item.productId}:${item.variantId}`;

    const packSize = Math.max(1, Number(item.packSize) || 1);

    const quantity = Math.max(0, Math.floor(Number(item.quantity) || 0));

    const batches = Array.isArray(item.batches)
      ? item.batches
          .filter(
            (batch) =>
              Number.isFinite(Number(batch.count)) &&
              Math.floor(Number(batch.count)) > 0 &&
              Number.isFinite(Number(batch.unitPrice)) &&
              Number(batch.unitPrice) >= 0,
          )
          .map((batch) => ({
            count: Math.floor(Number(batch.count)),
            unitPrice: Number(batch.unitPrice),
          }))
      : quantity > 0
        ? [
            {
              count: quantity * packSize,
              unitPrice: Number(item.price || 0) / packSize,
            },
          ]
        : [];

    if (!batches.length) continue;

    const previous = merged.get(key);

    const variantLabel = String(item.variantLabel || "").split(" · ")[0];

    const base = {
      ...item,
      key,
      variantLabel,
      unitPrice: Number(item.unitPrice) || 0,

      maxStock:
        item.maxStock == null
          ? null
          : Number(item.maxStock) *
            (Array.isArray(item.batches) ? 1 : packSize),
    };

    merged.set(
      key,
      calculateItem({
        ...(previous || base),

        batches: [...(previous?.batches || []), ...batches],
      }),
    );
  }

  let restored = [...merged.values()];

  // Check that restored kits are still complete.

  const kitIds = [
    ...new Set(restored.filter((item) => item.kitId).map((item) => item.kitId)),
  ];

  for (const kitId of kitIds) {
    const kitItems = restored.filter((item) => item.kitId === kitId);

    const totalQuantity = kitItems.reduce(
      (sum, item) => sum + item.quantity,
      0,
    );

    const kitSize = Number(kitItems[0]?.kitSize);

    if (
      !Number.isInteger(kitSize) ||
      kitSize < 1 ||
      totalQuantity !== kitSize
    ) {
      restored = breakKit(restored, kitId, null, 0);
    }
  }

  return restored;
}

// ==========================================
// CART PROVIDER
// ==========================================

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Keep the latest cart available to all
  // add/remove handlers, including rapid clicks.

  const itemsRef = useRef([]);
  const hydratedRef = useRef(false);

  const commitItems = useCallback((nextItems) => {
    itemsRef.current = nextItems;
    setItems(nextItems);
  }, []);

  // ==========================================
  // LOAD LOCAL STORAGE
  // ==========================================

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

      if (Array.isArray(saved)) {
        commitItems(restoreCart(saved));
      }
    } catch {
      commitItems([]);
    } finally {
      hydratedRef.current = true;
      setHydrated(true);
    }
  }, [commitItems]);

  // ==========================================
  // SAVE LOCAL STORAGE
  // ==========================================

  useEffect(() => {
    if (!hydrated) return;

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {}
  }, [items, hydrated]);

  // ==========================================
  // ADD NORMAL PRODUCT
  // ==========================================

  const addItem = useCallback(
    (product, variant, quantity = 1, options = {}) => {
      if (!hydratedRef.current) {
        throw new Error("Your cart is still loading.");
      }

      const incoming = normalizeCartItem(product, variant, quantity, options);

      const current = itemsRef.current;

      const existingQuantity = getCartVariantQuantity(
        current,
        incoming.productId,
        incoming.variantId,
      );

      const remaining =
        incoming.maxStock == null
          ? Infinity
          : Math.max(0, incoming.maxStock - existingQuantity);

      if (incoming.quantity > remaining) {
        throw new Error("Selected quantity exceeds available stock.");
      }

      commitItems(mergeCartItem(current, incoming));

      setIsOpen(true);
    },
    [commitItems],
  );

  // ==========================================
  // ADD CUSTOM KIT
  // ==========================================

  const addKit = useCallback(
    (selectedItems, kitOptionId) => {
      if (!hydratedRef.current) {
        throw new Error("Your cart is still loading.");
      }

      const kit = KIT_OPTIONS.find((option) => option.id === kitOptionId);

      if (!kit) {
        throw new Error("Invalid kit selection.");
      }

      if (
        !Number.isFinite(kit.discount) ||
        kit.discount < 0 ||
        kit.discount > 100
      ) {
        throw new Error("Invalid kit discount.");
      }

      if (!Array.isArray(selectedItems) || !selectedItems.length) {
        throw new Error("Please select your kit products.");
      }

      const current = itemsRef.current;
      const normalized = new Map();

      // Validate products using the local catalog.

      for (const entry of selectedItems) {
        const product = products.find((item) => item.id === entry.product?.id);

        const variant = product?.variants?.find(
          (item) => item.id === entry.variant?.id,
        );

        const quantity = Number(entry.quantity);

        if (
          !product ||
          !variant ||
          product.active === false ||
          product.kitEligible === false ||
          EXCLUDED_KIT_PRODUCTS.includes(product.slug) ||
          !Number.isInteger(quantity) ||
          quantity < 1
        ) {
          throw new Error("Your kit contains an invalid product.");
        }

        if (
          variant.inStock === false ||
          variant.price == null ||
          !Number.isFinite(Number(variant.price)) ||
          Number(variant.price) < 0
        ) {
          throw new Error(`${product.name} is unavailable.`);
        }

        const key = `${product.id}:${variant.id}`;

        const previous = normalized.get(key);

        normalized.set(key, {
          product,
          variant,
          quantity: (previous?.quantity ?? 0) + quantity,
        });
      }

      const selections = [...normalized.values()];

      // Validate complete kit quantity.

      const totalQuantity = selections.reduce(
        (sum, item) => sum + item.quantity,
        0,
      );

      if (totalQuantity !== kit.size) {
        throw new Error(`Please select exactly ${kit.size} items.`);
      }

      // Validate product limits and stock.

      const productCounts = new Map();

      for (const { product, variant, quantity } of selections) {
        const productQuantity = (productCounts.get(product.id) ?? 0) + quantity;

        productCounts.set(product.id, productQuantity);

        if (productQuantity > MAX_PER_PRODUCT) {
          throw new Error(
            `Maximum ${MAX_PER_PRODUCT} units of ${product.name} per kit.`,
          );
        }

        const existingQuantity = getCartVariantQuantity(
          current,
          product.id,
          variant.id,
        );

        if (
          variant.stock != null &&
          existingQuantity + quantity > Number(variant.stock)
        ) {
          throw new Error(`Not enough stock for ${product.name}.`);
        }
      }

      // Create unique kit group.

      const groupId =
        globalThis.crypto?.randomUUID?.() ||
        `kit-${Date.now()}-${Math.random().toString(36).slice(2)}`;

      // Calculate exact prices in cents.

      const subtotalCents = selections.reduce(
        (sum, item) =>
          sum + Math.round(Number(item.variant.price) * 100) * item.quantity,
        0,
      );

      const savingsCents = Math.round((subtotalCents * kit.discount) / 100);

      let allocatedSavings = 0;
      let processedSubtotal = 0;

      const kitItems = selections.map(({ product, variant, quantity }) => {
        const unitPriceCents = Math.round(Number(variant.price) * 100);

        const lineSubtotal = unitPriceCents * quantity;

        processedSubtotal += lineSubtotal;

        const cumulativeSavings =
          subtotalCents > 0
            ? Math.round((processedSubtotal / subtotalCents) * savingsCents)
            : 0;

        const lineSavings = cumulativeSavings - allocatedSavings;

        allocatedSavings = cumulativeSavings;

        const lineTotalCents = lineSubtotal - lineSavings;

        return calculateItem({
          key: `${product.id}:${variant.id}:${groupId}`,

          kitId: groupId,
          kitName: kit.name,
          kitSize: kit.size,
          kitDiscount: kit.discount,

          productId: product.id,
          variantId: variant.id,
          name: product.name,
          slug: product.slug,
          image: product.image,

          variantLabel: `${variant.label} · ${kit.size}-Item Kit`,

          unitPrice: unitPriceCents / 100,

          maxStock: variant.stock == null ? null : Number(variant.stock),

          batches: [
            {
              count: quantity,
              unitPrice: lineTotalCents / quantity / 100,
            },
          ],
        });
      });

      // Add the complete kit together.

      commitItems([...current, ...kitItems]);

      setIsOpen(true);

      return groupId;
    },
    [commitItems],
  );

  // ==========================================
  // REMOVE PRODUCT
  // ==========================================

  const removeItem = useCallback(
    (key) => {
      const current = itemsRef.current;

      const selected = current.find((item) => item.key === key);

      if (!selected) return;

      // Removing an item breaks the kit
      // and removes its discount.

      if (selected.kitId) {
        commitItems(breakKit(current, selected.kitId, key, 0));

        return;
      }

      commitItems(current.filter((item) => item.key !== key));
    },
    [commitItems],
  );

  // ==========================================
  // REMOVE COMPLETE KIT
  // ==========================================

  const removeKit = useCallback(
    (kitId) => {
      if (!kitId) return;

      commitItems(itemsRef.current.filter((item) => item.kitId !== kitId));
    },
    [commitItems],
  );

  // ==========================================
  // UPDATE QUANTITY
  // ==========================================

  const updateQuantity = useCallback(
    (key, quantity) => {
      const current = itemsRef.current;

      const selected = current.find((item) => item.key === key);

      if (!selected) return;

      let next = Math.floor(Number(quantity));

      if (!Number.isFinite(next)) return;

      next = Math.max(0, next);

      if (next === selected.quantity) {
        return;
      }

      // Validate total available stock.

      if (next > selected.quantity) {
        const existingQuantity = getCartVariantQuantity(
          current,
          selected.productId,
          selected.variantId,
        );

        const remaining =
          selected.maxStock == null
            ? Infinity
            : Math.max(0, selected.maxStock - existingQuantity);

        next =
          selected.quantity + Math.min(next - selected.quantity, remaining);

        if (next === selected.quantity) {
          return;
        }
      }

      // Changing a kit quantity converts
      // its products to ordinary cart items.

      if (selected.kitId) {
        commitItems(breakKit(current, selected.kitId, key, next));

        return;
      }

      // Normal product quantity update.

      const updated = current.flatMap((item) => {
        if (item.key !== key) {
          return [item];
        }

        if (next < 1) {
          return [];
        }

        if (next > item.quantity) {
          const count = next - item.quantity;

          return [
            calculateItem({
              ...item,

              batches: [
                ...item.batches,
                {
                  count,
                  unitPrice: item.unitPrice,
                },
              ],
            }),
          ];
        }

        let toRemove = item.quantity - next;

        const batches = item.batches.map((batch) => ({
          ...batch,
        }));

        for (let i = batches.length - 1; i >= 0 && toRemove > 0; i--) {
          const removed = Math.min(batches[i].count, toRemove);

          batches[i].count -= removed;
          toRemove -= removed;
        }

        return [
          calculateItem({
            ...item,

            batches: batches.filter((batch) => batch.count > 0),
          }),
        ];
      });

      commitItems(updated);
    },
    [commitItems],
  );

  // ==========================================
  // CART CONTROLS
  // ==========================================

  const clearCart = useCallback(() => commitItems([]), [commitItems]);

  const openCart = useCallback(() => setIsOpen(true), []);

  const closeCart = useCallback(() => setIsOpen(false), []);

  // ==========================================
  // CART TOTALS
  // ==========================================

  const subtotal = round(items.reduce((sum, item) => sum + item.lineTotal, 0));

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const kitSavings = round(
    items
      .filter((item) => item.kitId)
      .reduce(
        (sum, item) => sum + item.unitPrice * item.quantity - item.lineTotal,
        0,
      ),
  );

  const remaining = Math.max(0, CART_SETTINGS.freeShippingThreshold - subtotal);

  const freeShippingProgress = Math.min(
    100,
    (subtotal / CART_SETTINGS.freeShippingThreshold) * 100,
  );

  // ==========================================
  // CONTEXT VALUE
  // ==========================================

  const value = useMemo(
    () => ({
      items,
      isOpen,
      hydrated,

      addItem,
      addKit,
      removeItem,
      removeKit,
      updateQuantity,

      clearCart,
      openCart,
      closeCart,

      subtotal,
      itemCount,
      kitSavings,
      remaining,
      freeShippingProgress,

      qualifiesForFreeShipping: remaining <= 0,
    }),

    [
      items,
      isOpen,
      hydrated,
      addItem,
      addKit,
      removeItem,
      removeKit,
      updateQuantity,
      clearCart,
      openCart,
      closeCart,
      subtotal,
      itemCount,
      kitSavings,
      remaining,
      freeShippingProgress,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

// ==========================================
// USE CART HOOK
// ==========================================

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside <CartProvider>.");
  }

  return context;
}
