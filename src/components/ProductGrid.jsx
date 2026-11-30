"use client";

import { useState } from "react";
import { ArrowDown, Check } from "lucide-react";
import { products } from "@/data/products";
import ProductCard from "./ProductCard";
import QuickView from "./QuickView";

const PRODUCTS_PER_LOAD = 8;

export default function ProductGrid() {
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [visibleCount, setVisibleCount] = useState(PRODUCTS_PER_LOAD);

  const activeProducts = products.filter((product) => product.active !== false);

  const visibleProducts = activeProducts.slice(0, visibleCount);

  const hasMore = visibleCount < activeProducts.length;

  const handleLoadMore = () => {
    setVisibleCount((current) =>
      Math.min(current + PRODUCTS_PER_LOAD, activeProducts.length),
    );
  };

  return (
    <section
      id="shop"
      className="scroll-mt-24 bg-white px-2.5 py-12 sm:px-6 md:py-16 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mb-5 md:mb-8 text-left">
          <h2 className="section-heading">
            <span className="hero-gradient-text inline-block">Bestsellers.</span>
          </h2>
        </div>

        {activeProducts.length > 0 ? (
          <>
            <div className="grid grid-cols-2 gap-2.5 sm:gap-[15px] lg:grid-cols-3 xl:grid-cols-4">
              {visibleProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>

            <div className="mt-10 flex flex-col items-center gap-5">
              {hasMore ? (
                <button
                  type="button"
                  onClick={handleLoadMore}
                  className="btn-primary group h-[50px] gap-3 px-8 text-[13px] sm:h-[54px] sm:px-10 sm:text-[14px]"
                >
                  Load More Products
                  <ArrowDown
                    size={18}
                    strokeWidth={1.8}
                    className="btn-arrow-down"
                  />
                </button>
              ) : (
                <div
                  role="status"
                  className="text-primary flex items-center gap-2 font-sans text-[13px] font-medium"
                >
                  <Check size={17} />
                  You've viewed all products
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="bg-surface rounded-2xl px-6 py-16 text-center">
            <p className="text-muted font-sans text-sm">
              No products are available at the moment.
            </p>
          </div>
        )}
      </div>

      {quickViewProduct && (
        <QuickView
          product={quickViewProduct}
          onClose={() => setQuickViewProduct(null)}
        />
      )}
    </section>
  );
}
