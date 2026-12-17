"use client";

import { useState, useMemo, useRef, useEffect, useId } from "react";
import Link from "next/link";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";

import "swiper/css";

import { ArrowRight } from "lucide-react";
import { useProducts } from "@/context/CatalogContext";

import { useCart } from "@/context/CartContext";
import ProductCard from "./ProductCard";
import QuickView from "./QuickView";

// ==========================================
// CAROUSEL CONFIGURATION
// ==========================================

const SLIDE_SPEED = 5000;

const CAROUSEL_CONFIG = {
  eyebrow: "",
  title: "The",
  highlight: "Collection.",
  subline: "",

  // WooCommerce slugs.
  productSlugs: [
    "vls-3rt",
    "vls-2-trz",
    "vls-3rt-elora",
    "bpc157-10mg",
    "ghk-cu",
    "nad",
    "glow-10ml",
    "klow-80mg",
    "tesamorelin-10mg",
    "mots-c",
    "selank-10mg",
    "semax-10mg",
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
  const [quickViewProduct, setQuickViewProduct] = useState(null);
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

  const products = useProducts();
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
    products,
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
                  <ProductCard product={product} onQuickView={setQuickViewProduct} />
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </div>

      {quickViewProduct && (
        <QuickView
          product={quickViewProduct}
          onClose={() => setQuickViewProduct(null)}
        />
      )}

      {/* LINEAR CONTINUOUS MOVEMENT */}

      <style jsx global>{`
        .continuous-product-slider .swiper-wrapper {
          transition-timing-function: linear !important;
        }
      `}</style>
    </section>
  );
}
