"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";

import { products } from "@/data/products";

import {
  KIT_OPTIONS,
  MAX_PER_PRODUCT,
  EXCLUDED_KIT_PRODUCTS,
} from "@/data/kit";

import KitProductCard from "./KitProductCard";
import KitSummary from "./KitSummary";
import { useCart } from "@/context/CartContext";

const KIT_STORAGE_KEY = "voltera-kit-builder-v1";

// ==========================================
// ELIGIBLE PRODUCTS
// ==========================================

const eligibleProducts = products.filter(
  (product) =>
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
    ),
);

export default function KitBuilder() {
  const { addKit } = useCart();
  const [search, setSearch] = useState("");
  const [selectedKit, setSelectedKit] = useState(KIT_OPTIONS[0]);

  const [quantities, setQuantities] = useState({});
  const [cartMessage, setCartMessage] = useState("");
  const [hydrated, setHydrated] = useState(false);

  // ==========================================
  // RESTORE SAVED KIT
  // ==========================================

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KIT_STORAGE_KEY) || "null");

      if (saved) {
        const kit = KIT_OPTIONS.find((option) => option.id === saved.kitId);

        setSelectedKit(kit || KIT_OPTIONS[0]);

        if (saved.quantities && typeof saved.quantities === "object") {
          setQuantities(saved.quantities);
        }
      }
    } catch (error) {
      console.error("Unable to restore kit:", error);
    } finally {
      setHydrated(true);
    }
  }, []);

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
  }, [search]);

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

  const savingsCents = isComplete
    ? Math.round((subtotalCents * selectedKit.discount) / 100)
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

    setSelectedKit(kit);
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

  const handleAddToCart = () => {
    if (!isComplete) return;

    try {
      setCartMessage("");

      addKit(selectedItems, selectedKit.id);

      setQuantities({});
      setSearch("");
    } catch (error) {
      setCartMessage(error.message || "Unable to add your kit to the cart.");
    }
  };

  // ==========================================
  // PRODUCT LIMIT
  // ==========================================

  const getProductQuantity = (slug) =>
    selectedItems
      .filter((item) => item.product.slug === slug)
      .reduce((sum, item) => sum + item.quantity, 0);

  return (
    <section className="relative px-2.5 py-8 sm:px-6 lg:px-10 lg:py-12">
      <div className="mx-auto max-w-7xl">
        <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_330px] xl:grid-cols-[minmax(0,1fr)_350px] xl:gap-6">
          {/* LEFT: PRODUCTS */}

          <div className="order-2 min-w-0 lg:order-1">
            {/* SEARCH */}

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
                  className="focus:border-primary text-primary h-12 w-full rounded-2xl border border-[#DCE8ED] bg-white pr-10 pl-11 text-sm transition-colors outline-none placeholder:text-[#91A3AB] [&::-webkit-search-cancel-button]:hidden"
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

            {/* PRODUCT GRID */}

            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-2 gap-2.5 sm:gap-[15px] xl:grid-cols-3">
                {filteredProducts.map((product) => (
                  <KitProductCard
                    key={product.id}
                    product={product}
                    quantities={quantities}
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

                <p className="text-muted mt-2 text-sm">
                  Try searching for another compound.
                </p>

                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="btn-primary mt-5 px-5 py-3 text-sm"
                >
                  Show All Products
                </button>
              </div>
            )}
          </div>

          {/* RIGHT: KIT SUMMARY */}

          <div className="order-1 min-w-0 lg:sticky lg:top-28 lg:order-2">
            <KitSummary
              selectedKit={selectedKit}
              onKitChange={handleKitChange}
              selectedItems={selectedItems}
              totalQuantity={totalQuantity}
              subtotal={subtotal}
              savings={savings}
              total={total}
              onAdd={handleAdd}
              onRemove={handleRemove}
              onReset={handleReset}
              onAddToCart={handleAddToCart}
              cartMessage={cartMessage}
            />
          </div>
        </div>

        {/* RESEARCH DISCLAIMER */}

        <p className="text-muted text-ng-data border-primary/10 mt-12 border-t pt-5 leading-6">
          All products are intended for scientific and laboratory research only.
          Not for human or veterinary use.
        </p>
      </div>
    </section>
  );
}
