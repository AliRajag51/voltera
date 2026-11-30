"use client";

import { useState, useMemo, useRef } from "react";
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

function ProductCard({ product, isNew }) {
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
  const hiddenCount = Math.max(0, variants.length - MAX_PILLS);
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
            <FlaskConical size={48} strokeWidth={1.2} className="text-primary/25" />
          </div>
        )}

        <span className="arrival-card-badges">
          {isNew && <span className="arrival-badge arrival-badge--new">New</span>}
          {savePercent > 0 && (
            <span className="arrival-badge arrival-badge--save">
              Save {savePercent}%
            </span>
          )}
        </span>
      </Link>

      <div className="flex flex-1 flex-col px-2 pt-3 pb-2 sm:px-3 sm:pt-4 sm:pb-3">
        <Link href={productUrl} className="block">
          <h3 className="font-heading text-text group-hover:text-primary line-clamp-1 text-[15px] leading-tight font-medium tracking-[-0.02em] transition-colors sm:text-[18px]">
            {product.name}
          </h3>
        </Link>

        <div className="mt-2 flex min-w-0 flex-nowrap items-center gap-1 overflow-hidden sm:gap-1.5">
          {variants.slice(0, MAX_PILLS).map((variant, index) => {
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
                onClick={() => setSelectedIndex(index)}
                className={`arrival-pill ${selected ? "is-selected" : ""}`}
              >
                {shortLabel(variant.label)}
              </button>
            );
          })}

          {hiddenCount > 0 && (
            <Link href={productUrl} className="arrival-pill">
              +{hiddenCount}
            </Link>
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
              <span className="text-muted font-sans text-[12px]">View pricing</span>
            )}
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!canAdd}
            aria-label={
              !inStock ? `${product.name} is out of stock` : `Add ${product.name} to cart`
            }
            className={`arrival-cart ${added ? "is-added" : ""}`}
          >
            {adding ? (
              <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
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

const SLIDE_SPEED = 5000;

export default function CardSlider({ currentProduct = null }) {
  const swiperRef = useRef(null);
  const pausedRef = useRef(false);

  // Freeze the marquee exactly where it is while the pointer is over it.
  const pauseSlider = () => {
    const swiper = swiperRef.current;
    if (!swiper?.autoplay?.running) return;

    pausedRef.current = true;
    swiper.autoplay.stop();
    const current = swiper.getTranslate();
    swiper.setTransition(0);
    swiper.setTranslate(current);
  };

  // Finish the interrupted slide at the same pace, then carry on looping.
  const resumeSlider = () => {
    const swiper = swiperRef.current;
    if (!swiper || !pausedRef.current) return;

    pausedRef.current = false;

    const target = -swiper.snapGrid[swiper.snapIndex];
    const step =
      (swiper.slidesSizesGrid[0] ?? swiper.width) +
      (Number(swiper.params.spaceBetween) || 0);
    const remaining = Math.abs(target - swiper.getTranslate());

    if (!Number.isFinite(target) || remaining < 1) {
      swiper.autoplay.start();
      return;
    }

    swiper.once("transitionEnd", () => {
      if (!pausedRef.current) swiper.autoplay.start();
    });
    swiper.slideTo(
      swiper.activeIndex,
      Math.max(60, Math.round((SLIDE_SPEED * remaining) / step)),
      false,
    );
  };

  const sortedProducts = useMemo(() => {
    const displayProducts = products.filter(
      (product) =>
        product.active !== false && product.slug !== currentProduct?.slug,
    );

    return currentProduct
      ? [...displayProducts].sort((a, b) => {
          // Same form (Lyophilized / Sprays / …) first, then same category.
          const score = (p) =>
            (currentProduct.form && p.form === currentProduct.form ? 2 : 0) +
            (p.category === currentProduct.category ? 1 : 0);

          return score(b) - score(a);
        })
      : displayProducts;
  }, [currentProduct?.slug, currentProduct?.category, currentProduct?.form]);

  const sliderProducts = useMemo(
    () =>
      sortedProducts.map((product) => ({
        ...product,
        sliderKey: product.id ?? product.slug,
      })),
    [sortedProducts],
  );

  if (!sortedProducts.length) return null;

  return (
    <section
      id={currentProduct ? "more-compounds" : "new-arrivals"}
      aria-labelledby="bestsellers-title"
      className="relative overflow-hidden bg-white py-12 md:py-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <header className="mb-3 flex items-center justify-between gap-4 md:mb-6">
          <div className="min-w-0 max-w-[640px]">
            <h2 id="bestsellers-title" className="section-heading">
              {currentProduct ? (
                <>
                  Related{" "}
                  <span className="hero-gradient-text inline-block">
                    Compounds.
                  </span>
                </>
              ) : (
                <>
                  New{" "}
                  <span className="hero-gradient-text inline-block">Arrivals.</span>
                </>
              )}
            </h2>
          </div>

          {!currentProduct && (
            <Link
              href="/shop"
              className="text-primary group/link inline-flex shrink-0 items-center gap-2 font-sans text-sm font-semibold"
            >
              View all<span className="hidden sm:inline">&nbsp;products</span>
              <ArrowRight
                size={16}
                strokeWidth={2.2}
                aria-hidden="true"
                className="transition-transform duration-300 group-hover/link:translate-x-1"
              />
            </Link>
          )}
        </header>

        <div
          className="relative isolate"
          onMouseEnter={pauseSlider}
          onMouseLeave={resumeSlider}
        >
          <Swiper
            modules={[Autoplay]}
            loop={sliderProducts.length > 4}
            speed={SLIDE_SPEED}
            autoplay={
              sliderProducts.length > 4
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
            slidesPerView={2}
            slidesPerGroup={1}
            spaceBetween={10}
            watchOverflow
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

              if (
                window.matchMedia("(prefers-reduced-motion: reduce)").matches
              ) {
                swiper.autoplay?.stop();
              }
            }}
            className="continuous-product-slider !overflow-hidden [mask-image:linear-gradient(to_right,transparent_0%,black_8px,black_calc(100%-8px),transparent_100%)] !py-2 lg:[mask-image:linear-gradient(to_right,transparent_0%,black_20px,black_calc(100%-20px),transparent_100%)]"
            aria-label="Research peptide product slider"
          >
            {sliderProducts.map((product) => (
              <SwiperSlide key={product.sliderKey} className="!h-auto">
                <div className="h-full">
                  <ProductCard product={product} isNew={!currentProduct} />
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </div>
    </section>
  );
}
