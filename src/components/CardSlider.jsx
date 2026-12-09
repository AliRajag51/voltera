"use client";

import { useState, useMemo, useRef, useEffect, useId } from "react";
import Link from "next/link";
import Image from "next/image";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";

import "swiper/css";

import {
  ArrowRight,
  Check,
  FlaskConical,
  LoaderCircle,
  ShoppingCart,
  Sparkles,
} from "lucide-react";
import { products } from "@/data/products";

import { useCart } from "@/context/CartContext";

function formatPrice(value) {
  if (value == null || !Number.isFinite(Number(value))) {
    return null;
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(value));
}

function getProductVariants(product) {
  if (Array.isArray(product.variants) && product.variants.length) {
    return product.variants.map((variant, index) => ({
      ...variant,
      label:
        variant.strength ||
        variant.size ||
        variant.label ||
        variant.title ||
        variant.name ||
        `Option ${index + 1}`,
    }));
  }

  return [
    {
      id: product.id,
      label: "Standard",
      price: product.price,
      compareAt: product.compareAt,
    },
  ];
}
// "10mg (5mg + 5mg)" -> "10mg" so pills stay on one line.
const shortLabel = (label = "") =>
  label.replace(/\s*\(.*\)\s*$/, "").trim() || label;

const MAX_PILLS = 2;

function ProductCard({ product, isNew, spotlight = false }) {
  const { addItem } = useCart();

  const variants = getProductVariants(product);

  const defaultIndex =
    Number.isInteger(product.defaultVariant) &&
    product.defaultVariant >= 0 &&
    product.defaultVariant < variants.length
      ? product.defaultVariant
      : 0;

  const [selectedIndex, setSelectedIndex] = useState(defaultIndex);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const selectedVariant = variants[selectedIndex] || variants[0];
  const price = selectedVariant?.price;
  const compareAt = selectedVariant?.compareAt;

  const inStock =
    selectedVariant?.available !== false &&
    selectedVariant?.inStock !== false &&
    (selectedVariant?.stock == null || Number(selectedVariant.stock) > 0);

  const hasPrice = price != null && Number.isFinite(Number(price));

  const hasDiscount =
    hasPrice &&
    compareAt != null &&
    Number.isFinite(Number(compareAt)) &&
    Number(compareAt) > Number(price);

  const savePercent = hasDiscount
    ? Math.round((1 - Number(price) / Number(compareAt)) * 100)
    : 0;

  const productUrl = `/products/${product.slug}`;
  const canAdd = inStock && hasPrice && !adding;

  const handleAddToCart = async () => {
    if (!canAdd) return;
    setAdding(true);

    try {
      await addItem(product, selectedVariant, 1);
      setAdded(true);
      window.setTimeout(() => setAdded(false), 1800);
    } catch (error) {
      console.error("Unable to add product to cart:", error);
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className="arrival-card group">
      <Link
        href={productUrl}
        aria-label={`View ${product.name}`}
        className="arrival-card-media"
      >
        {product.image ? (
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes="(max-width: 639px) 50vw, (max-width: 1023px) 33vw, 25vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <FlaskConical
              size={48}
              strokeWidth={1.2}
              className="text-primary/25"
            />
          </div>
        )}

        {hasDiscount && (
          <div className="absolute top-2 left-2 z-20 inline-flex items-center gap-1 rounded-lg border border-[#D8B46A]/50 bg-linear-to-r from-[#F5E4B7] via-[#E8C77B] to-[#D9AA57] px-2.5 py-1.5 font-sans text-[10px] leading-none font-bold tracking-wide text-[#594018] shadow-[0_3px_10px_rgba(0,0,0,0.12)] sm:top-3 sm:left-3 sm:text-[11px]">
            {savePercent > 0 ? `−${savePercent}%` : "SALE"}
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col px-2 pt-3 pb-2 sm:px-3 sm:pt-4 sm:pb-3">
        <div className="flex min-w-0 items-center gap-1.5">
          <Link href={productUrl} className="block min-w-0">
            <h3 className="font-heading text-text group-hover:text-primary line-clamp-1 text-[15px] leading-tight font-medium tracking-[-0.02em] transition-colors sm:text-[18px]">
              {product.name}
            </h3>
          </Link>

          {spotlight && (
            <span
              title="Hand-picked by our lab team"
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#D8B46A]/60 bg-[#FFF8EC] px-1.5 py-[2px] font-sans text-[8.5px] leading-none font-bold tracking-[0.08em] text-[#8A6418] uppercase sm:text-[9px]"
            >
              <Sparkles size={8} strokeWidth={2.4} aria-hidden="true" />
              Spotlight
            </span>
          )}
        </div>

        {/* VARIANT SELECTOR */}

        <div className="mt-2 flex min-w-0 flex-wrap items-center gap-1 sm:gap-1.5">
          {variants.length <= MAX_PILLS ? (
            variants.map((variant, index) => {
              const selected = selectedIndex === index;

              const unavailable =
                variant.available === false ||
                variant.inStock === false ||
                (variant.stock != null && Number(variant.stock) < 1);

              return (
                <button
                  key={variant.id ?? index}
                  type="button"
                  title={variant.label}
                  disabled={unavailable}
                  aria-pressed={selected}
                  onClick={() => {
                    setSelectedIndex(index);
                    setAdded(false);
                  }}
                  className={`arrival-pill ${
                    selected ? "is-selected" : ""
                  } ${unavailable ? "cursor-not-allowed opacity-40" : ""}`}
                >
                  {shortLabel(variant.label)}
                </button>
              );
            })
          ) : (
            <>
              <span className="arrival-pill is-selected">
                {shortLabel(selectedVariant.label)}
              </span>

              <select
                aria-label={`Select strength for ${product.name}`}
                value={selectedIndex}
                onChange={(event) => {
                  setSelectedIndex(Number(event.target.value));
                  setAdded(false);
                }}
                className="arrival-pill swiper-no-swiping border-primary/15 text-primary max-w-full min-w-0 cursor-pointer border bg-white outline-none"
              >
                {variants.map((variant, index) => {
                  const unavailable =
                    variant.available === false ||
                    variant.inStock === false ||
                    (variant.stock != null && Number(variant.stock) < 1);

                  return (
                    <option
                      key={variant.id ?? index}
                      value={index}
                      disabled={unavailable}
                    >
                      {shortLabel(variant.label)}
                      {unavailable ? " — Out of stock" : ""}
                    </option>
                  );
                })}
              </select>
            </>
          )}
        </div>

        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          <div className="min-w-0">
            {hasPrice ? (
              <>
                {hasDiscount && (
                  <span className="block font-sans text-[11px] leading-none text-[#91A3AB] line-through sm:text-[12px]">
                    {formatPrice(compareAt)}
                  </span>
                )}
                <span className="mt-1 block font-sans text-[17px] leading-none font-bold tracking-tight text-[var(--navy)] sm:text-[21px]">
                  {formatPrice(price)}
                </span>
              </>
            ) : (
              <span className="text-muted font-sans text-[12px]">
                View pricing
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!canAdd}
            aria-label={
              !inStock
                ? `${product.name} is out of stock`
                : `Add ${product.name} to cart`
            }
            className={`arrival-cart ${added ? "is-added" : ""}`}
          >
            {adding ? (
              <LoaderCircle
                size={18}
                className="animate-spin"
                aria-hidden="true"
              />
            ) : added ? (
              <Check size={18} strokeWidth={2.4} aria-hidden="true" />
            ) : (
              <ShoppingCart size={17} strokeWidth={2} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
// ==========================================
// CAROUSEL CONFIGURATION
// ==========================================

const SLIDE_SPEED = 5000;

const CAROUSEL_CONFIG = {
  eyebrow: "The full range",
  title: "More possibilities.",
  highlight: "One standard.",
  subline:
    "A wide selection of research compounds in multiple strengths and formats, each backed by its own certificate of analysis.",

  productSlugs: [
    "vls-3rt",
    "vls-2trz",
    "vls-1sm",
    "bpc-157",
    "ghk-cu",
    "nad-plus",
    "glow",
    "klow",
    "tesamorelin",
    "mots-c",
    "selank",
    "semax",
  ],

  relatedTitle: "Related",
  relatedHighlight: "Compounds.",
  relatedEyebrow: "",
  relatedSubline: "",
};

// ==========================================
// MAIN CAROUSEL
// ==========================================

export default function CardSlider({
  currentProduct = null,
  title,
  highlight,
  eyebrow,
  subline,
  productSlugs,
}) {
  const swiperRef = useRef(null);
  const headingId = useId();

  const hoveredRef = useRef(false);
  const focusedRef = useRef(false);
  const touchingRef = useRef(false);
  const reducedMotionRef = useRef(false);

  const { isOpen: isCartOpen } = useCart();
  const cartOpenRef = useRef(isCartOpen);

  const [manuallyPaused, setManuallyPaused] = useState(false);
  const manuallyPausedRef = useRef(false);

  // ==========================================
  // PRODUCT SELECTION
  // ==========================================

  const selectedSlugs = productSlugs ?? CAROUSEL_CONFIG.productSlugs;

  const sliderProducts = useMemo(() => {
    const displayProducts = products.filter(
      (product) =>
        product.active !== false && product.slug !== currentProduct?.slug,
    );

    // Related products retain the existing
    // category and form prioritization.

    if (currentProduct) {
      const score = (product) =>
        (currentProduct.form && product.form === currentProduct.form ? 2 : 0) +
        (product.category === currentProduct.category ? 1 : 0);

      return [...displayProducts].sort((a, b) => score(b) - score(a));
    }

    // An empty list displays the entire active catalog.

    if (!selectedSlugs.length) {
      return displayProducts;
    }

    return [...new Set(selectedSlugs)]
      .map((slug) => displayProducts.find((product) => product.slug === slug))
      .filter(Boolean);
  }, [
    selectedSlugs,
    currentProduct?.slug,
    currentProduct?.form,
    currentProduct?.category,
  ]);

  const canAutoplay = sliderProducts.length > 4;

  const sectionTitle =
    title ??
    (currentProduct ? CAROUSEL_CONFIG.relatedTitle : CAROUSEL_CONFIG.title);

  const sectionHighlight =
    highlight ??
    (currentProduct
      ? CAROUSEL_CONFIG.relatedHighlight
      : CAROUSEL_CONFIG.highlight);

  const sectionEyebrow =
    eyebrow ??
    (currentProduct ? CAROUSEL_CONFIG.relatedEyebrow : CAROUSEL_CONFIG.eyebrow);

  const sectionSubline =
    subline ??
    (currentProduct ? CAROUSEL_CONFIG.relatedSubline : CAROUSEL_CONFIG.subline);

  // ==========================================
  // AUTOPLAY MANAGEMENT
  // ==========================================

  const shouldPause = () =>
    hoveredRef.current ||
    focusedRef.current ||
    touchingRef.current ||
    cartOpenRef.current ||
    reducedMotionRef.current ||
    manuallyPausedRef.current;

  const pauseSlider = () => {
    const swiper = swiperRef.current;

    if (!swiper || swiper.destroyed) return;

    // Read the actual rendered position before
    // interrupting the animation.

    const currentTranslate = swiper.getTranslate();

    swiper.autoplay?.stop();

    swiper.setTransition(0);
    swiper.setTranslate(currentTranslate);

    swiper.animating = false;

    swiper.updateProgress(currentTranslate);
    swiper.updateSlidesClasses();
  };

  const resumeSlider = () => {
    const swiper = swiperRef.current;

    if (
      !swiper ||
      swiper.destroyed ||
      !canAutoplay ||
      shouldPause() ||
      swiper.autoplay?.running
    ) {
      return;
    }

    // Synchronize Swiper with its current position
    // before restarting autoplay.

    swiper.updateProgress();
    swiper.updateActiveIndex();
    swiper.updateSlidesClasses();

    swiper.setTransition(0);

    swiper.autoplay?.start();
  };

  const handleMouseEnter = () => {
    hoveredRef.current = true;
    pauseSlider();
  };

  const handleMouseLeave = () => {
    hoveredRef.current = false;
    resumeSlider();
  };

  const handleFocus = () => {
    focusedRef.current = true;
    pauseSlider();
  };

  const handleBlur = (event) => {
    if (event.currentTarget.contains(event.relatedTarget)) {
      return;
    }

    focusedRef.current = false;
    resumeSlider();
  };

  const handleManualPause = () => {
    const next = !manuallyPausedRef.current;

    manuallyPausedRef.current = next;
    setManuallyPaused(next);

    if (next) {
      pauseSlider();
    } else {
      resumeSlider();
    }
  };

  // ==========================================
  // PAUSE WHEN CART DRAWER OPENS
  // ==========================================

  useEffect(() => {
    cartOpenRef.current = isCartOpen;

    if (isCartOpen) {
      pauseSlider();
    } else {
      resumeSlider();
    }
  }, [isCartOpen]);

  // ==========================================
  // REDUCED MOTION SUPPORT
  // ==========================================

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");

    const handleMotionChange = () => {
      reducedMotionRef.current = media.matches;

      if (media.matches) {
        pauseSlider();
      } else {
        resumeSlider();
      }
    };

    handleMotionChange();

    media.addEventListener("change", handleMotionChange);

    return () => {
      media.removeEventListener("change", handleMotionChange);
    };
  }, [canAutoplay]);

  // ==========================================
  // NO PRODUCTS
  // ==========================================

  if (!sliderProducts.length) return null;

  return (
    <section
      id={currentProduct ? "more-compounds" : "the-collection"}
      aria-labelledby={headingId}
      className="relative overflow-hidden bg-white py-12 md:py-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* ==========================================
            SECTION HEADER
        ========================================== */}

        <header className="mb-3 flex items-center justify-between gap-4 md:mb-6">
          <div className="max-w-[640px] min-w-0">
            {sectionEyebrow && (
              <p className="text-muted mb-2 font-sans text-[11px] font-semibold tracking-[0.18em] uppercase">
                {sectionEyebrow}
              </p>
            )}

            <h2 id={headingId} className="section-heading">
              {sectionTitle}{" "}
              {sectionHighlight && (
                <span className="hero-gradient-text inline-block">
                  {sectionHighlight}
                </span>
              )}
            </h2>

            {sectionSubline && (
              <p className="text-muted mt-3 max-w-[58ch] text-pretty font-sans text-[14px] leading-[1.65] sm:text-[15px]">
                {sectionSubline}
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            {!currentProduct && (
              <Link
                href="/shop"
                className="text-primary group/link inline-flex shrink-0 items-center gap-2 font-sans text-sm font-semibold"
              >
                View all
                <span className="hidden sm:inline">&nbsp;products</span>
                <ArrowRight
                  size={16}
                  strokeWidth={2.2}
                  aria-hidden="true"
                  className="transition-transform duration-300 group-hover/link:translate-x-1"
                />
              </Link>
            )}
          </div>
        </header>

        {/* ==========================================
            SINGLE-ROW PRODUCT CAROUSEL
        ========================================== */}

        <div
          className="relative isolate"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onFocusCapture={handleFocus}
          onBlurCapture={handleBlur}
        >
          <Swiper
            modules={[Autoplay]}

            loop={canAutoplay}

            speed={SLIDE_SPEED}

            autoplay={
              canAutoplay
                ? {
                    delay: 0,
                    disableOnInteraction: false,
                    pauseOnMouseEnter: false,
                    waitForTransition: true,
                  }
                : false
            }

            allowTouchMove
            grabCursor
            watchOverflow

            slidesPerView={2}
            slidesPerGroup={1}
            spaceBetween={10}

            breakpoints={{
              640: {
                slidesPerView: 2,
                spaceBetween: 12,
              },

              768: {
                slidesPerView: 3,
                spaceBetween: 15,
              },

              1024: {
                slidesPerView: 4,
                spaceBetween: 15,
              },
            }}

            onSwiper={(swiper) => {
              swiperRef.current = swiper;

              reducedMotionRef.current = window.matchMedia(
                "(prefers-reduced-motion: reduce)",
              ).matches;

              if (shouldPause()) {
                pauseSlider();
              }
            }}

            onTouchStart={() => {
              touchingRef.current = true;
              pauseSlider();
            }}

            onTouchEnd={(swiper) => {
              touchingRef.current = false;

              requestAnimationFrame(() => {
                if (swiper.destroyed) return;

                if (!shouldPause()) {
                  resumeSlider();
                }
              });
            }}

            className="continuous-product-slider !overflow-hidden [mask-image:linear-gradient(to_right,transparent_0%,black_8px,black_calc(100%-8px),transparent_100%)] !py-2 lg:[mask-image:linear-gradient(to_right,transparent_0%,black_20px,black_calc(100%-20px),transparent_100%)]"

            aria-label="Research peptide product carousel"
          >
            {sliderProducts.map((product) => (
              <SwiperSlide key={product.id ?? product.slug} className="!h-auto">
                <div className="h-full">
                  <ProductCard
                    product={product}
                    isNew={!currentProduct}
                    spotlight={!currentProduct}
                  />
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </div>

      {/* LINEAR CONTINUOUS MOVEMENT */}

      <style jsx global>{`
        .continuous-product-slider .swiper-wrapper {
          transition-timing-function: linear !important;
        }
      `}</style>
    </section>
  );
}
