"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { products } from "@/data/products";
import ProductCard from "./ProductCard";
import QuickView from "./QuickView";
import Link from "next/link";

// ==========================================
// CONFIGURE BESTSELLING PRODUCTS
// ==========================================

const BESTSELLER_SLUGS = [
  "vls-3rt",
  "vls-2trz",
  "vls-1sm",
  "bpc-157",
  "ghk-cu",
  "nad-plus",
  "glow",
  "klow",
];

const MAX_PRODUCTS = 8;

const bestSellers = BESTSELLER_SLUGS.map((slug) =>
  products.find((product) => product.slug === slug && product.active !== false),
)
  .filter(Boolean)
  .slice(0, MAX_PRODUCTS);

export default function ProductGrid() {
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  return (
    <section
      id="shop"
      className="scroll-mt-24 bg-white px-2.5 py-12 sm:px-6 md:py-16 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        {/* ==========================================
            SECTION HEADING
        ========================================== */}

        <div className="mb-5 flex items-center justify-between gap-3 md:mb-8">
          <h2 className="section-heading text-left">
            <span className="hero-gradient-text inline-block">
              Bestsellers.
            </span>
          </h2>

          <Link
            href="/shop"
            className="group border-primary/20 text-ng-data text-primary hover:border-primary hover:bg-primary inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border px-3 py-2 font-semibold transition-all duration-300 hover:text-white sm:gap-2 sm:px-5 sm:py-3"
          >
            Browse All Compounds
            <ArrowUpRight
              size={16}
              className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </Link>
        </div>

        {/* ==========================================
            BESTSELLING PRODUCTS
        ========================================== */}

        {bestSellers.length > 0 ? (
          <div className="grid grid-cols-2 gap-2.5 sm:gap-[15px] lg:grid-cols-3 xl:grid-cols-4">
            {bestSellers.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onQuickView={setQuickViewProduct}
              />
            ))}
          </div>
        ) : (
          <div className="bg-surface rounded-2xl px-6 py-16 text-center">
            <p className="text-muted font-sans text-sm">
              No products are available at the moment.
            </p>
          </div>
        )}
      </div>

      {/* ==========================================
          QUICK VIEW
      ========================================== */}

      {quickViewProduct && (
        <QuickView
          product={quickViewProduct}
          onClose={() => setQuickViewProduct(null)}
        />
      )}
    </section>
  );
}
