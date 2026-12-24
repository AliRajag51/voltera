"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";

import { useCatalog, useProducts } from "@/context/CatalogContext";

import {
  KIT_OPTIONS,
  MAX_PER_PRODUCT,
  EXCLUDED_KIT_PRODUCTS,
  getKitOptions,
} from "@/data/kit";

import KitProductCard from "./KitProductCard";
import KitSummary from "./KitSummary";
import { useCart } from "@/context/CartContext";
import MobileKitSummary from "./MobileKitSummary";

const KIT_STORAGE_KEY = "voltera-kit-builder-v1";

// ==========================================
// ELIGIBLE PRODUCTS
// ==========================================

const isKitEligible = (product) =>
    product.active !== false &&
    product.kitEligible !== false &&
    !EXCLUDED_KIT_PRODUCTS.includes(product.slug) &&
    product.variants?.some(
      (variant) =>
        variant.inStock !== false &&
        variant.price != null &&
        Number.isFinite(Number(variant.price)) &&
        Number(variant.price) >= 0 &&
        (variant.stock == null || Number(variant.stock) > 0),
    );

export default function KitBuilder({ bogoOffer = null, editKit = "" }) {
  const router = useRouter();
  const {
    addKit,
    items: cartItems = [],
    kits = [],
    kitOffers,
    hydrated: cartReady,
  } = useCart();
  // This shopper's own cart is the last word: WooCommerce adds a free match
  // only for someone who gets the "buy 1, get the same 1 free" offer. The kit
  // offers go to the same people as that offer, so either one is the sign.
  // The free match is the BOGO's: none once it has ended.
  const { bogoEnded } = useCatalog();
  const offer = bogoEnded ? null : kitOffers || cartItems.some((item) => item.autoFree) ? "match" : bogoOffer;
  const products = useProducts();
  const eligibleProducts = useMemo(
    () => products.filter(isKitEligible),
    [products],
  );
  const [search, setSearch] = useState("");
  const kitOptions = useMemo(() => getKitOptions(kitOffers), [kitOffers]);
  const [kitId, setKitId] = useState(KIT_OPTIONS[0].id);
  const selectedKit = kitOptions.find((kit) => kit.id === kitId) || kitOptions[0];

  // The kit in the cart being edited, if any.
  const editing = editKit ? kits.find((kit) => kit.id === editKit) || null : null;
  const loadedKit = useRef(false);
  const [saving, setSaving] = useState(false);

  const [quantities, setQuantities] = useState({});
  const [cartMessage, setCartMessage] = useState("");
  const [hydrated, setHydrated] = useState(false);

  // ==========================================
  // RESTORE SAVED KIT
  // ==========================================

  useEffect(() => {
    if (editKit) return; // The cart's kit is loaded instead.
    try {
      const saved = JSON.parse(localStorage.getItem(KIT_STORAGE_KEY) || "null");

      if (saved) {
        const kit = KIT_OPTIONS.find((option) => option.id === saved.kitId);

        setKitId((kit || KIT_OPTIONS[0]).id);

        if (saved.quantities && typeof saved.quantities === "object") {
          setQuantities(saved.quantities);
        }
      }
    } catch (error) {
      console.error("Unable to restore kit:", error);
    } finally {
      setHydrated(true);
    }
  }, [editKit]);

  // ==========================================
  // EDIT A KIT FROM THE CART
  // ==========================================

  useEffect(() => {
    if (!editing || loadedKit.current) return;
    loadedKit.current = true;

    const picks = {};
    for (const line of editing.lines) {
      for (const product of products) {
        const variant = product.variants?.find(
          (option) => Number(option.wooId ?? option.id) === line.id,
        );
        if (!variant) continue;
        const key = `${product.slug}:${variant.id}`;
        picks[key] = { key, product, variant, quantity: line.quantity };
        break;
      }
    }
    setKitId((KIT_OPTIONS.find((kit) => kit.size === editing.size) || KIT_OPTIONS[0]).id);
    setQuantities(picks);
  }, [editing, products]);

  // ==========================================
  // SAVE KIT SELECTIONS
  // ==========================================

  useEffect(() => {
    if (!hydrated) return;

    try {
      localStorage.setItem(
        KIT_STORAGE_KEY,
        JSON.stringify({
          kitId: selectedKit.id,
          quantities,
        }),
      );
    } catch (error) {
      console.error("Unable to save kit:", error);
    }
  }, [selectedKit.id, quantities, hydrated]);

  // ==========================================
  // SEARCH
  // ==========================================

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return eligibleProducts;

    return eligibleProducts.filter((product) =>
      [
        product.name,
        product.slug,
        product.category,
        ...(product.variants ?? []).map((variant) => variant.label),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  }, [search, eligibleProducts]);

  // ==========================================
  // SELECTED KIT ITEMS
  // ==========================================

  const selectedItems = Object.values(quantities);

  const totalQuantity = selectedItems.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );

  const remaining = Math.max(0, selectedKit.size - totalQuantity);

  // Calculate in cents to avoid floating-point
  // rounding issues with currency.

  const subtotalCents = selectedItems.reduce(
    (sum, item) =>
      sum + Math.round(Number(item.variant.price) * 100) * item.quantity,
    0,
  );

  const isComplete = totalQuantity === selectedKit.size;

  // Rounded per item, as WooCommerce does, so this is the price in the cart.
  const savingsCents = isComplete
    ? selectedItems.reduce((sum, item) => {
        const price = Math.round(Number(item.variant.price) * 100);
        return (
          sum + (item.variant.dailyDrop ? 0 : price - Math.round((price * (100 - selectedKit.discount)) / 100)) *
              item.quantity
        );
      }, 0)
    : 0;

  const subtotal = subtotalCents / 100;
  const savings = savingsCents / 100;
  const total = (subtotalCents - savingsCents) / 100;

  // ==========================================
  // ADD PRODUCT
  // ==========================================

  const handleAdd = (product, variant) => {
    if (
      !variant ||
      variant.inStock === false ||
      variant.price == null ||
      !Number.isFinite(Number(variant.price)) ||
      Number(variant.price) < 0
    ) {
      return;
    }

    setCartMessage("");

    const key = `${product.slug}:${variant.id}`;

    setQuantities((previous) => {
      const items = Object.values(previous);

      const currentTotal = items.reduce((sum, item) => sum + item.quantity, 0);

      const productTotal = items
        .filter((item) => item.product.slug === product.slug)
        .reduce((sum, item) => sum + item.quantity, 0);

      const currentQuantity = previous[key]?.quantity ?? 0;

      if (
        currentTotal >= selectedKit.size ||
        productTotal >= MAX_PER_PRODUCT ||
        (variant.stock != null && currentQuantity >= Number(variant.stock))
      ) {
        return previous;
      }

      return {
        ...previous,
        [key]: {
          key,
          product,
          variant,
          quantity: currentQuantity + 1,
        },
      };
    });
  };

  // ==========================================
  // REMOVE PRODUCT
  // ==========================================

  const handleRemove = (key) => {
    setCartMessage("");

    setQuantities((previous) => {
      const currentItem = previous[key];

      if (!currentItem) return previous;

      if (currentItem.quantity <= 1) {
        const next = { ...previous };
        delete next[key];
        return next;
      }

      return {
        ...previous,
        [key]: {
          ...currentItem,
          quantity: currentItem.quantity - 1,
        },
      };
    });
  };

  // ==========================================
  // CHANGE KIT SIZE
  // ==========================================

  const handleKitChange = (kit) => {
    if (totalQuantity > kit.size) return;

    setKitId(kit.id);
    setCartMessage("");
  };

  // ==========================================
  // RESET
  // ==========================================

  const handleReset = () => {
    setQuantities({});
    setSearch("");
    setCartMessage("");
  };

  // ==========================================
  // CART INTEGRATION
  // ==========================================

  const handleAddToCart = async () => {
    if (!isComplete || saving) return;

    try {
      setCartMessage("");
      setSaving(true);

      await addKit(selectedItems, {
        size: selectedKit.size,
        replace: editing?.id || "",
      });

      if (editing) {
        router.push("/cart");
        return;
      }
      setQuantities({});
      setSearch("");
    } catch (error) {
      setCartMessage(error.message || "Unable to add your kit to the cart.");
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // PRODUCT LIMIT
  // ==========================================

  const getProductQuantity = (slug) =>
    selectedItems
      .filter((item) => item.product.slug === slug)
      .reduce((sum, item) => sum + item.quantity, 0);
const summaryProps = {
  selectedKit,
  onKitChange: handleKitChange,
  selectedItems,
  totalQuantity,
  subtotal,
  savings,
  total,
  onAdd: handleAdd,
  onRemove: handleRemove,
  onReset: handleReset,
  onAddToCart: handleAddToCart,
  cartMessage:
    cartMessage ||
    (editKit && cartReady && !editing && !saving
      ? "That kit is no longer in your cart, so this will be a new one."
      : ""),
  bogoOffer: offer,
  kitOptions,
  kitOffers,
  editing: Boolean(editing),
  saving,
};

return (
  <section className="relative px-2.5 pt-8 pb-32 sm:px-6 lg:px-10 lg:py-12">
    <div className="mx-auto max-w-7xl">
      <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_330px] xl:grid-cols-[minmax(0,1fr)_350px] xl:gap-6">
        {/* ==========================================
            LEFT: PRODUCTS
        ========================================== */}

        <div className="min-w-0">
          {/* ==========================================
              MOBILE KIT SIZE SELECTION
          ========================================== */}

          <div className="mb-5 grid grid-cols-2 gap-2.5 lg:hidden">
            {kitOptions.map((kit) => {
              const selected = selectedKit.id === kit.id;

              return (
                <button
                  key={kit.id}
                  type="button"
                  disabled={totalQuantity > kit.size}
                  aria-pressed={selected}
                  onClick={() => handleKitChange(kit)}
                  className={`flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-2xl border px-3 py-3.5 text-left transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-40 ${
                    selected
                      ? "border-[var(--gold-deep)] bg-[#FFFCF5] ring-1 ring-[var(--gold-deep)]/20"
                      : "border-[var(--hairline)] bg-white"
                  }`}
                >
                  <div>
                    <span className="text-ng-label text-muted block font-medium">
                      {kit.name}
                    </span>

                    <span className="font-heading text-primary mt-1 block text-base font-semibold">
                      {kit.size} Items
                    </span>
                  </div>

                  {kit.discount > 0 && (
                    <span className="shrink-0 rounded-full bg-linear-to-r from-[#F5E4B7] to-[#E8C77B] px-2.5 py-1.5 text-[10px] font-bold whitespace-nowrap text-[#594018] sm:text-[11px]">
                      Save {kit.discount}%
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* ==========================================
              SEARCH
          ========================================== */}

          <div className="mb-5 flex flex-wrap items-center gap-3 sm:flex-nowrap">
            <div className="relative w-full min-w-0 sm:flex-1 lg:max-w-97">
              <Search
                size={17}
                className="text-primary/50 pointer-events-none absolute top-1/2 left-4 -translate-y-1/2"
              />

              <label htmlFor="kit-search" className="sr-only">
                Search kit products
              </label>

              <input
                id="kit-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search research compounds..."
                className="focus:border-primary text-primary text-ng-data h-12 w-full rounded-2xl border border-[#DCE8ED] bg-white pr-10 pl-11 transition-colors outline-none placeholder:text-[#91A3AB] [&::-webkit-search-cancel-button]:hidden"
              />

              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch("")}
                  className="text-primary hover:bg-primary/5 absolute top-1/2 right-3 flex size-7 -translate-y-1/2 items-center justify-center rounded-full"
                >
                  <X size={15} />
                </button>
              )}
            </div>
          </div>

          {/* ==========================================
              PRODUCT GRID
          ========================================== */}

          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-[15px] xl:grid-cols-3">
              {filteredProducts.map((product) => (
                <KitProductCard
                  key={product.id}
                  product={product}
                  quantities={quantities}
                  discount={selectedKit.discount}
                  onAdd={handleAdd}
                  onRemove={handleRemove}
                  remaining={remaining}
                  productLimitReached={
                    getProductQuantity(product.slug) >= MAX_PER_PRODUCT
                  }
                />
              ))}
            </div>
          ) : (
            <div className="border-primary/10 flex min-h-[300px] flex-col items-center justify-center rounded-2xl border bg-[#F7F9FC] p-6 text-center">
              <Search size={30} className="text-primary/30" />

              <h3 className="font-heading text-primary mt-4 text-xl font-semibold">
                No matching products
              </h3>

              <p className="text-muted text-ng-body mt-2">
                Try searching for another compound.
              </p>

              <button
                type="button"
                onClick={() => setSearch("")}
                className="btn-hero-primary text-ng-data mt-5 px-5 py-3"
              >
                Show All Products
              </button>
            </div>
          )}
        </div>

        {/* ==========================================
            RIGHT: DESKTOP KIT SUMMARY
        ========================================== */}

        <div className="hidden min-w-0 lg:sticky lg:top-28 lg:block">
          <div className="max-h-[calc(100dvh-130px)] [scrollbar-width:thin] overflow-y-auto rounded-[24px]">
            <KitSummary {...summaryProps} />
          </div>
        </div>
      </div>

      {/* ==========================================
          RESEARCH DISCLAIMER
      ========================================== */}

      <p className="text-muted text-ng-data border-primary/10 mt-12 border-t pt-5 leading-6">
        All products are intended for scientific and laboratory research only.
        Not for human or veterinary use.
      </p>
    </div>

    {/* ==========================================
        MOBILE FLOATING BAR & BOTTOM SHEET
    ========================================== */}

    <MobileKitSummary {...summaryProps} />
  </section>
);
}
