"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, FlaskConical } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { isSkinCare } from "@/lib/skin-care";
import WaitlistButton from "./WaitlistButton";
import { useCatalog } from "@/context/CatalogContext";
import DailyDropBadge from "@/components/DailyDropBadge";
import LimitedSupplyBadge from "@/components/LimitedSupplyBadge";
import { isLimitedSupply } from "@/lib/limited-supply";
import BogoPrice from "@/components/BogoPrice";
import { PROMO_PERCENT, promoLive, promoPrice } from "@/lib/promo";
import CoaBadge from "@/components/CoaBadge";

import { isVariantOnSale, getDiscountPercentage } from "@/lib/sales";

const formatPrice = (price) => {
  if (price == null || !Number.isFinite(Number(price))) {
    return null;
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(price));
};

// Card pills show the headline dose only, e.g. "10mg (5mg + 5mg)" -> "10mg".
// The full label stays in the title tooltip and in Quick View.
const shortLabel = (label = "") =>
  label.replace(/\s*\(.*\)\s*$/, "").trim() || label;

const PILL_BASE =
  "inline-flex h-6 min-w-0 items-center justify-center rounded-full border px-2.5 font-sans text-ng-data leading-none font-semibold whitespace-nowrap transition-all duration-200 sm:h-[32px] sm:px-3";
const PILL_SELECTED = "border-[var(--cta-navy)] bg-[#e3f1fc] text-primary";

export default function ProductCard({
  product,
  onQuickView,
  preferSaleVariant = false,
  bogo = false,
}) {
  const [selectedVariant, setSelectedVariant] = useState(() => {
    const drop = product.variants?.findIndex((entry) => entry.dailyDrop) ?? -1;
    if (drop >= 0) return drop;

    if (preferSaleVariant) {
      const saleIndex = product.variants?.findIndex(isVariantOnSale);

      if (saleIndex >= 0) return saleIndex;
    }

    return product.defaultVariant ?? 0;
  });

  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");

  const { addItem } = useCart();
  const { isBogo } = useCatalog();
  // `bogo` is known at once on the shop and sales pages; elsewhere the
  // catalogue finds out a moment after the page loads.
  const variants = product.variants ?? [];
  const variant = variants[selectedVariant];
  const showBogo = (bogo && !variant?.dailyDrop) || isBogo(product, variant);

  const isOnSale = isVariantOnSale(variant);
  const discountPercentage = getDiscountPercentage(variant);

  const inStock =
    variant?.inStock !== false &&
    (variant?.stock == null || Number(variant.stock) > 0);

  const hasPrice =
    variant?.price != null && Number.isFinite(Number(variant.price));

  const canAdd = Boolean(variant && inStock && hasPrice);

  const handleAddToCart = async () => {
    if (!canAdd || adding) return;

    try {
      setAdding(true);
      setError("");

      await addItem(product, variant, 1);
    } catch (err) {
      setError(err.message || "Unable to add to cart.");
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className="product-glow-card group relative isolate flex h-full min-w-0 flex-col overflow-hidden rounded-[22px] sm:rounded-[26px]">
      <div aria-hidden="true" className="product-glow-border" />

      <div className="relative z-10 flex h-full min-w-0 flex-col rounded-[20px] bg-white p-1.5 sm:rounded-[24px] sm:p-2.5">
        <div className="relative aspect-square overflow-hidden rounded-[18px] bg-[var(--ivory)] sm:rounded-[22px]">
          <Link
            href={`/products/${product.slug}`}
            aria-label={`View ${product.name}`}
            className="relative block h-full w-full"
          >
            {(variant?.image || product.image) ? (
              <Image
                src={variant?.image || product.image}
                alt={product.name}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <FlaskConical
                  size={44}
                  className="text-primary/30"
                  strokeWidth={1.2}
                />
              </div>
            )}
            {(isOnSale || showBogo || variant?.dailyDrop || isLimitedSupply(product.slug)) && (
              <div className="absolute top-2 left-2 z-20 flex flex-col items-start gap-1.5 font-sans text-[10px] leading-none font-bold tracking-wide sm:top-3 sm:left-3 sm:text-[11px]">
                {variant?.dailyDrop && <DailyDropBadge />}
                <LimitedSupplyBadge slug={product.slug} short />
                {showBogo && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8B46A]/70 bg-[#0b1c3e] px-2.5 py-1.5 text-[#F5D694] shadow-[0_3px_10px_rgba(0,0,0,0.25)]">
                    <span aria-hidden="true" className="size-1.5 rounded-full bg-[#F1CA7D]" />
                    BOGO DEAL
                  </span>
                )}
                {isOnSale && (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-[#D8B46A]/50 bg-linear-to-r from-[#F5E4B7] via-[#E8C77B] to-[#D9AA57] px-2.5 py-1.5 text-[#594018] shadow-[0_3px_10px_rgba(0,0,0,0.12)]">
                    {discountPercentage > 0 ? `−${discountPercentage}%` : "SALE"}
                  </span>
                )}
              </div>
            )}
          </Link>

          <CoaBadge
            product={product}
            variant={variant}
            className="absolute bottom-2 left-2 z-20 sm:bottom-3 sm:left-3"
          />

          {/* QUICK VIEW */}

          <button
            type="button"
            onClick={() => onQuickView?.(product)}
            aria-label={`Quick view ${product.name}`}
            className="text-primary absolute top-2 right-2 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-[var(--hairline)] bg-white/95 shadow-sm transition-colors duration-150 hover:border-[#b9c9d6] hover:bg-[#e3f1fc] sm:top-3 sm:right-3 sm:h-9 sm:w-9"
          >
            <Eye size={17} strokeWidth={1.8} />
          </button>
        </div>

        {/* =========================
      PRODUCT INFO
  ========================= */}

        <div className="flex min-w-0 flex-1 flex-col px-1 pt-2 pb-1 sm:px-1.5 sm:pt-4 sm:pb-1.5">
          {/* TITLE */}

          <Link href={`/products/${product.slug}`} className="block">
            <h3 className="font-heading group-hover:text-primary text-ng-body leading-[1.25] font-medium tracking-[-0.03em] text-[var(--navy)] transition-colors sm:text-base md:text-lg">
              {product.name}
            </h3>
          </Link>

          {/* VARIANT SELECTOR */}

          <div className="mt-2 min-h-[24px] sm:mt-3 sm:min-h-[32px]">
            {/* Skin care has no size options to show. */}
            {isSkinCare(product) ? null : variants.length > 1 ? (
              <div className="flex min-w-0 flex-wrap items-center gap-1 sm:gap-1.5">
                {variants.map((item, index) => {
                  const selected = selectedVariant === index;

                  const unavailable =
                    item.inStock === false ||
                    (item.stock != null && Number(item.stock) < 1);

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedVariant(index);
                        setError("");
                      }}
                      aria-pressed={selected}
                      title={item.label}
                      className={`${PILL_BASE} shrink-0 ${unavailable && !selected ? "opacity-50" : ""} ${
                        selected
                          ? PILL_SELECTED
                          : "border-primary/15 text-primary hover:border-primary-light/40 hover:bg-primary-light/10"
                      } ${unavailable ? "cursor-not-allowed opacity-40" : ""}`}
                    >
                      {shortLabel(item.label)}
                    </button>
                  );
                })}
              </div>
            ) : (
              <span
                aria-current="true"
                title={variant?.label}
                className={`${PILL_BASE} ${PILL_SELECTED} align-top`}
              >
                {shortLabel(variant?.label ?? "Standard")}
              </span>
            )}
          </div>
          {/* =========================
        PRICE
    ========================= */}

          <div className="mt-auto pt-2 sm:pt-3">
            {showBogo && hasPrice ? (
              <BogoPrice
                price={variant.price}
                className="border-t border-[#EDF2F4] pt-2 sm:pt-3"
              />
            ) : hasPrice && promoLive() && !variant?.dailyDrop ? (
              // New Year sale: the price after the sitewide percent, given at checkout (client, 2027-01-01).
              <div className="flex min-h-[34px] flex-wrap items-center gap-x-2 gap-y-0.5 border-t border-[#EDF2F4] pt-2 sm:min-h-[42px] sm:pt-3">
                <span className="font-sans text-[16px] font-bold text-[#8f1b2c] sm:text-[19px]">
                  {formatPrice(promoPrice(variant.price))}
                </span>
                <span className="text-ng-data text-[#91A3AB] line-through">{formatPrice(variant.price)}</span>
                <span className="rounded-full bg-[#FFF4DC] px-2 py-0.5 font-sans text-[11px] font-bold text-[#7a4b00] sm:text-[12px]">
                  {PROMO_PERCENT}% off
                </span>
              </div>
            ) : (
              <div className="flex min-h-[34px] flex-wrap items-center gap-x-2 gap-y-0.5 border-t border-[#EDF2F4] pt-2 sm:min-h-[42px] sm:pt-3">
                <span className="font-sans text-[16px] font-bold text-[var(--navy)] sm:text-[19px]">
                  {hasPrice ? formatPrice(variant.price) : "Price pending"}
                </span>

                {isOnSale && (
                  <span className="text-ng-data text-[#91A3AB] line-through">
                    {formatPrice(variant.compareAt)}
                  </span>
                )}
              </div>
            )}

            {/* ERROR */}

            {error && (
              <p role="alert" className="text-ng-data mt-2 text-red-600">
                {error}
              </p>
            )}

            {/* =========================
          ADD TO CART BUTTON
      ========================= */}

            {variant && !inStock && hasPrice ? (
              <WaitlistButton
                size="sm"
                className="relative z-10 mt-2 sm:mt-3"
                productId={variant.id}
                productName={`${product.name}${variant.label ? ` ${variant.label}` : ""}`}
              />
            ) : (
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!canAdd || adding}
              aria-label={`Add ${product.name} to cart`}
              aria-busy={adding}
              className="btn-primary text-ng-data mt-2 h-9 w-full px-3 sm:mt-3 sm:h-11"
            >
              {adding ? (
                <span className="flex items-center gap-2">
                  <span
                    className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                    aria-hidden="true"
                  />
                  Adding...
                </span>
              ) : (
                <span>
                  {!inStock
                    ? "Coming Soon"
                    : !hasPrice
                      ? "Unavailable"
                      : "Add to Cart"}
                </span>
              )}
            </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
