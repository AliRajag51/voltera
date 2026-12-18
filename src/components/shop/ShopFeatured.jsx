"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

import { ArrowUpRight, Minus, Plus, FlaskConical } from "lucide-react";

import { useCatalog, useProducts } from "@/context/CatalogContext";
import { formatCartMoney, useCart } from "@/context/CartContext";
import BogoBadge from "../BogoBadge";
import BogoPrice from "../BogoPrice";
import TestingBadge from "../TestingBadge";

// ==========================================
// FEATURED PRODUCT CONFIGURATION
// ==========================================

// WooCommerce slugs.
const FEATURED_SLUGS = ["vls-3rt", "bpc157-10mg", "vls-2-trz"];

const PILL_BASE =
  "inline-flex h-7 items-center justify-center rounded-full border px-3 font-sans text-ng-data leading-none font-semibold whitespace-nowrap transition-all duration-200 sm:h-8";

export default function ShopFeatured() {
  const products = useProducts();
  const featuredProducts = FEATURED_SLUGS.map((slug) =>
    products.find(
      (product) => product.slug === slug && product.variants?.length > 0,
    ),
  ).filter(Boolean);

  const { addItem, items, hydrated } = useCart();

  const [productIndex, setProductIndex] = useState(0);

  const [variantIndex, setVariantIndex] = useState(
    featuredProducts[0]?.defaultVariant ?? 0,
  );

  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");

  const product = featuredProducts[productIndex];

  const variant = product?.variants?.[variantIndex];
  const { isBogo } = useCatalog();

  if (!product || !variant) return null;

  const hasPrice =
    variant.price != null &&
    Number.isFinite(Number(variant.price)) &&
    Number(variant.price) >= 0;

  const cartQuantity = items
    .filter(
      (item) => item.productId === product.id && item.variantId === variant.id,
    )
    .reduce((sum, item) => sum + item.quantity, 0);

  const availableStock =
    variant.stock == null
      ? Infinity
      : Math.max(0, Number(variant.stock) - cartQuantity);

  const inStock = variant.inStock !== false && availableStock > 0;

  const canAdd = hydrated && hasPrice && inStock && quantity <= availableStock;

  const isOnSale =
    hasPrice &&
    variant.compareAt != null &&
    Number(variant.compareAt) > Number(variant.price);

  const handleProductChange = (index) => {
    setProductIndex(index);

    setVariantIndex(featuredProducts[index].defaultVariant ?? 0);

    setQuantity(1);
    setError("");
  };

  const handleVariantChange = (index) => {
    setVariantIndex(index);
    setQuantity(1);
    setError("");
  };

  const handleAddToCart = async () => {
    if (!canAdd) return;

    try {
      setError("");
      await addItem(product, variant, quantity);
      setQuantity(1);
    } catch (error) {
      setError(error.message || "Unable to add product to cart.");
    }
  };

  return (
    <section className="page-hero-background border-border relative isolate overflow-hidden border-b px-4 pt-28 pb-10 sm:px-6 sm:pt-32 lg:px-8 lg:pt-36 lg:pb-16">
      <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-20">
        {/* ==========================================
            LEFT CONTENT
        ========================================== */}

        <div className="max-w-2xl">
          <span className="border-primary/15 text-ng-label text-primary inline-flex items-center gap-2 rounded-full border bg-white/80 px-3 py-1.5 font-semibold tracking-wider uppercase">
            <span className="size-1.5 rounded-full bg-[var(--gold-deep)]" />
            The Voltera Collection
          </span>

          <h1 className="font-heading text-primary mt-5 text-[clamp(32px,5vw,60px)] leading-[1.08] font-semibold tracking-[-0.045em]">
            Research without
            <br className="hidden lg:block" />
            <span className="hero-gradient-text"> compromise.</span>
          </h1>

          <p className="text-muted text-ng-body mt-5 max-w-[480px] font-sans leading-[1.8] lg:text-base">
            Independently tested by accredited US laboratories. Fully documented
            and available in multiple strengths and formats.
          </p>

          {/* TESTING BADGE */}

          <TestingBadge className="mt-4 sm:mt-6" />
        </div>

        {/* ==========================================
            RIGHT FEATURED PRODUCT
        ========================================== */}

        <div className="mx-auto w-full max-w-[500px] lg:ml-auto">
          <article className="border-primary/10 rounded-[24px] border bg-white/90 p-3 shadow-[0_16px_50px_rgba(21,46,77,0.08)] sm:p-4">
            {/* PRODUCT IMAGE & VARIANTS */}

            <div className="flex items-start gap-4">
              <Link
                href={`/products/${product.slug}`}
                className="relative aspect-[0.85] w-[105px] shrink-0 overflow-hidden rounded-2xl bg-[var(--ivory)] sm:w-[140px]"
              >
                {(variant?.image || product.image) ? (
                  <Image
                    src={variant?.image || product.image}
                    alt={product.name}
                    fill
                    sizes="140px"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <FlaskConical size={35} className="text-primary/30" />
                  </div>
                )}
                <BogoBadge product={product} variant={variant} className="absolute top-1.5 left-1.5 z-10" />
              </Link>

              <div className="min-w-0 flex-1 py-1">
                <p
                  title="Hand-picked by our lab team for this month"
                  className="mb-1.5 inline-flex items-center gap-1.5 font-sans text-[10px] font-bold tracking-[0.14em] text-[var(--gold-deep)] uppercase sm:text-[11px]"
                >
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-[var(--gold)]"
                  />
                  Product Spotlight
                </p>

                <Link href={`/products/${product.slug}`}>
                  <h2 className="font-heading text-primary text-lg leading-tight font-semibold tracking-[-0.03em] transition-colors hover:text-[var(--gold-deep)] sm:text-[25px]">
                    {product.name}
                  </h2>
                </Link>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {product.variants.map((item, index) => {
                    const selected = index === variantIndex;

                    const unavailable =
                      item.inStock === false ||
                      (item.stock != null && Number(item.stock) < 1);

                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={unavailable}
                        aria-pressed={selected}
                        title={item.label}
                        onClick={() => handleVariantChange(index)}
                        className={`${PILL_BASE} ${
                          selected
                            ? "border-primary bg-primary text-white"
                            : "border-primary/15 text-primary hover:bg-primary-soft bg-white"
                        } ${
                          unavailable ? "cursor-not-allowed opacity-40" : ""
                        }`}
                      >
                        {item.label?.replace(/\s*\(.*\)\s*$/, "").trim()}
                      </button>
                    );
                  })}
                </div>

                <span
                  className={`text-ng-data mt-3 inline-flex items-center gap-1.5 font-medium ${
                    inStock ? "text-[#16804D]" : "text-muted"
                  }`}
                >
                  <span className="size-1.5 rounded-full bg-current" />

                  {inStock ? "In Stock" : "Coming Soon"}
                </span>
              </div>
            </div>

            {/* ==========================================
                PRICE & QUANTITY
            ========================================== */}

            <div className="border-primary/5 mt-3 flex items-center justify-between gap-3 rounded-2xl border bg-[#F7F9FC] px-3 py-3 sm:px-4">
              {hasPrice && isBogo(product, variant) ? (
                <BogoPrice price={variant.price} size="md" />
              ) : (
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-sans text-[22px] leading-none font-bold text-[var(--navy)] sm:text-[28px]">
                  {hasPrice
                    ? formatCartMoney(Number(variant.price) * quantity)
                    : "Unavailable"}
                </span>

                {isOnSale && (
                  <span className="text-ng-data text-[#91A3AB] line-through">
                    {formatCartMoney(Number(variant.compareAt) * quantity)}
                  </span>
                )}
              </div>
              )}

              <div className="border-primary/10 flex h-9 shrink-0 items-center gap-1 rounded-full border bg-white p-0.5 sm:h-10">
                <button
                  type="button"
                  disabled={quantity <= 1}
                  onClick={() =>
                    setQuantity((current) => Math.max(1, current - 1))
                  }
                  aria-label="Decrease quantity"
                  className="text-primary hover:bg-primary-soft flex size-7 items-center justify-center rounded-full transition-colors disabled:opacity-30 sm:size-8"
                >
                  <Minus size={15} />
                </button>

                <span className="text-ng-data text-primary min-w-5 text-center font-sans font-semibold">
                  {quantity}
                </span>

                <button
                  type="button"
                  disabled={!inStock || quantity >= availableStock}
                  onClick={() =>
                    setQuantity((current) =>
                      Math.min(availableStock, current + 1),
                    )
                  }
                  aria-label="Increase quantity"
                  className="bg-primary flex size-7 items-center justify-center rounded-full text-white transition-colors hover:bg-[var(--navy)] disabled:opacity-30 sm:size-8"
                >
                  <Plus size={15} />
                </button>
              </div>
            </div>

            {/* ==========================================
                ACTION BUTTONS
            ========================================== */}

            <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <button
                type="button"
                disabled={!canAdd}
                onClick={handleAddToCart}
                className="btn-hero-primary text-ng-data flex min-h-11 items-center justify-center gap-2 px-4 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {!inStock
                  ? "Coming Soon"
                  : !hasPrice
                    ? "Unavailable"
                    : "Add to Cart"}
              </button>

              <Link
                href={`/coa?q=${encodeURIComponent(product.name)}`}
                className="border-primary/20 text-ng-data text-primary hover:bg-primary-soft inline-flex items-center justify-center gap-1.5 rounded-full border bg-white px-3 font-semibold whitespace-nowrap transition-colors sm:px-5"
              >
                View COA
                <ArrowUpRight size={15} />
              </Link>
            </div>

            {error && (
              <p role="alert" className="text-ng-data mt-3 text-red-600">
                {error}
              </p>
            )}
          </article>

          {/* ==========================================
              FEATURED PRODUCT SWITCHER
          ========================================== */}

          <div className="mt-3 grid grid-cols-3 gap-2">
            {featuredProducts.map((item, index) => {
              const selected = productIndex === index;

              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => handleProductChange(index)}
                  className={`flex min-w-0 items-center gap-2 rounded-xl border p-1.5 text-left transition-all duration-300 sm:p-2 ${
                    selected
                      ? "border-[var(--gold-deep)] bg-[#FFF9EF]"
                      : "border-primary/10 hover:border-primary/30 bg-white/70"
                  }`}
                >
                  <span className="relative size-9 shrink-0 overflow-hidden rounded-lg bg-[var(--ivory)] sm:size-12">
                    {item.image && (
                      <Image
                        src={item.image}
                        alt=""
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    )}
                  </span>

                  <span
                    title={item.name}
                    className="text-ng-data text-primary min-w-0 truncate font-semibold"
                  >
                    {item.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
