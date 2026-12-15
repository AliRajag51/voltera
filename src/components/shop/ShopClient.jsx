"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";

import { PRODUCT_FORMS } from "@/data/forms";
import { useProducts } from "@/context/CatalogContext";
import ProductCard from "../ProductCard";
import QuickView from "../QuickView";
import CustomSelect from "../CustomSelect";
import Image from "next/image";

import Link from "next/link";

import ActiveOffers from "../sales/ActiveOffers";
import BogoBanner from "../sales/BogoBanner";
import KitBanner from "../sales/KitBanner";
import RewardTiers from "../sales/RewardTiers";

import { isProductOnSale, getProductMaxDiscount } from "@/lib/sales";

import { getActivePromotions } from "@/data/promotions";
import ShopFeatured from "./ShopFeatured";
import ShopCategories from "./ShopCategories";

const getProductPrice = (product) => {
  const price = Number(product.variants?.[product.defaultVariant ?? 0]?.price);

  return Number.isFinite(price) ? price : null;
};

const categoryOptions = [
  { value: "all", label: "All" },
  ...PRODUCT_FORMS.map(({ slug, label }) => ({ value: slug, label })),
];

export default function ShopClient({
  initialSearch = "",
  initialCategory = "all",
  mode = "all",
  bogoLive = false,
  bogoOffer = null,
  banner = <BogoBanner />,
}) {
  const isSalesPage = mode === "sale";
  const catalog = useProducts();

  // The sales page lists reduced products and, while a buy-one-get-one offer is
  // running, every product it covers (all but Bac Water and other supplies).
  const isBogo = (product) => bogoLive && product.form !== "supplies";

  const baseProducts = useMemo(
    () =>
      isSalesPage
        ? catalog.filter(
            (product) =>
              isProductOnSale(product) ||
              (bogoLive && product.form !== "supplies"),
          )
        : catalog,
    [isSalesPage, bogoLive, catalog],
  );

  const activePromotions = isSalesPage ? getActivePromotions() : [];

  // Keep your existing states below.
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState(
    categoryOptions.some((option) => option.value === initialCategory)
      ? initialCategory
      : "all",
  );
  const [sort, setSort] = useState("featured");
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  // ==========================================
  // SEARCH & SORT
  // ==========================================

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();

    const result = baseProducts.filter((product) => {
      if (category !== "all" && product.form !== category) {
        return false;
      }

      if (!term) return true;

      const searchableText = [
        product.name,
        product.slug,
        product.category,
        product.description,
        ...(product.variants ?? []).map((variant) => variant.label),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(term);
    });

    switch (sort) {
      case "name":
        return result.sort((a, b) => a.name.localeCompare(b.name));

      case "price-low":
        return result.sort(
          (a, b) =>
            (getProductPrice(a) ?? Infinity) - (getProductPrice(b) ?? Infinity),
        );

      case "price-high":
        return result.sort(
          (a, b) =>
            (getProductPrice(b) ?? -Infinity) -
            (getProductPrice(a) ?? -Infinity),
        );

      case "discount":
        return result.sort(
          (a, b) => getProductMaxDiscount(b) - getProductMaxDiscount(a),
        );

      default:
        return result;
    }
  }, [search, sort, category, baseProducts]);

  return (
    <main className="min-h-screen">
      {isSalesPage ? banner : <ShopFeatured />}

      {isSalesPage && <RewardTiers />}

      {isSalesPage && <KitBanner bogoOffer={bogoOffer} />}

      {isSalesPage && <ActiveOffers promotions={activePromotions} />}

      <section
        id={isSalesPage ? "sale-products" : "shop-products"}
        aria-label={isSalesPage ? "Products on sale" : "Shop products"}
        className="relative scroll-mt-28 px-2.5 py-10 sm:px-6 lg:px-10"
      >
        <div className="mx-auto max-w-7xl">
          {isSalesPage ? (
            <ShopCategories
              products={catalog}
              category={null}
              hrefFor={(slug) =>
                slug === "all" ? "/shop" : `/shop?category=${slug}`
              }
            />
          ) : (
            <ShopCategories
              products={baseProducts}
              category={category}
              onCategoryChange={setCategory}
            />
          )}
          {/* ==========================================
              SEARCH & SORT
          ========================================== */}

          <div className="flex min-w-0 flex-col gap-3 border-b border-[#E2EDF2] pb-6 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            {/* SEARCH */}

            <div className="relative w-full min-w-0 sm:flex-1 lg:max-w-[390px]">
              <Search
                size={17}
                className="text-primary/60 pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 sm:left-4"
              />

              <label htmlFor="shop-search" className="sr-only">
                Search products
              </label>

              <input
                id="shop-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search products..."
                className="focus:border-primary text-ng-data h-11 w-full min-w-0 rounded-2xl border border-[#DCE8ED] bg-white pr-10 pl-10 text-[var(--navy)] transition-colors outline-none placeholder:text-[#91A3AB] sm:h-12 sm:pl-11 [&::-webkit-search-cancel-button]:hidden"
              />

              {/* CLEAR SEARCH */}

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="text-primary absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full transition-colors hover:bg-[#E6F9FB]"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* CATEGORY */}

            {isSalesPage && (
              <CustomSelect
                id="shop-category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                placeholder="Category"
                className="w-full sm:w-[210px] sm:shrink-0 lg:ml-auto"
                options={categoryOptions}
              />
            )}

            {/* SORT */}

            <CustomSelect
              id="shop-sort"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              placeholder="Sort products"
              className="w-full sm:w-[190px] sm:shrink-0"
              options={[
                { value: "featured", label: "Featured" },

                ...(isSalesPage
                  ? [
                      {
                        value: "discount",
                        label: "Biggest Savings",
                      },
                    ]
                  : []),

                { value: "name", label: "Name A–Z" },
                { value: "price-low", label: "Price: Low to High" },
                { value: "price-high", label: "Price: High to Low" },
              ]}
            />
          </div>

          {/* ==========================================
              PRODUCT GRID
          ========================================== */}

          {filteredProducts.length > 0 ? (
            <div className="mt-8 grid grid-cols-2 gap-2.5 sm:gap-[15px] lg:grid-cols-3 xl:grid-cols-4">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  preferSaleVariant={isSalesPage}
                  bogo={isBogo(product)}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>
          ) : (
            /* NO PRODUCTS FOUND */

            <div className="flex min-h-72 flex-col items-center justify-center text-center">
              <Search size={30} className="text-primary/35" />

              <h2 className="font-heading text-primary mt-4 text-xl font-bold">
                {isSalesPage && baseProducts.length === 0
                  ? "No active sales"
                  : "No matching products"}
              </h2>

              <p className="text-muted text-ng-body mt-2">
                {isSalesPage && baseProducts.length === 0
                  ? "Check back later for our latest offers and promotions."
                  : category !== "all" && !search
                    ? `No products are listed under ${
                        categoryOptions.find(
                          (option) => option.value === category,
                        )?.label
                      } yet.`
                    : "Try searching for another product or strength."}
              </p>

              {isSalesPage && baseProducts.length === 0 ? (
                <Link
                  href="/shop"
                  className="btn-primary mt-5 inline-flex items-center justify-center px-6 py-3"
                >
                  Browse the Full Catalog
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setSort("featured");
                    setCategory("all");
                  }}
                  className="group text-ng-data relative mt-5 inline-flex items-center justify-center overflow-hidden rounded-full bg-[linear-gradient(110deg,var(--color-primary),var(--color-secondary))] px-6 py-3 font-semibold text-white shadow-md transition-all duration-500 ease-out hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98]"
                >
                  <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(110deg,var(--color-primary-dark),var(--color-primary))] opacity-0 transition-opacity duration-500 ease-in-out group-hover:opacity-100" />

                  <span className="relative z-10">
                    {isSalesPage
                      ? "Show All Sale Products"
                      : "Show All Products"}
                  </span>
                </button>
              )}
            </div>
          )}

          {/* ==========================================
              RESEARCH DISCLAIMER
          ========================================== */}

          <p className="text-muted text-ng-data mt-12 border-t border-[#E2EDF2] pt-5 leading-6">
            All products are intended for scientific and laboratory research
            only. Not for human or veterinary use.
          </p>
        </div>
      </section>

      {quickViewProduct && (
        <QuickView
          product={quickViewProduct}
          onClose={() => setQuickViewProduct(null)}
        />
      )}
    </main>
  );
}
