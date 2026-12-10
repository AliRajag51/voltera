"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ArrowUpRight, FlaskConical } from "lucide-react";

import { formatKitPrice } from "@/data/kit";

export default function KitProductCard({
  product,
  quantities,
  onAdd,
  onRemove,
  remaining,
  productLimitReached,
  discount = 0,
  bogo = false,
}) {
  const variants = product.variants ?? [];

  const [selectedIndex, setSelectedIndex] = useState(
    product.defaultVariant ?? 0,
  );

  const variant = variants[selectedIndex];

  const itemKey = `${product.slug}:${variant?.id}`;

  const quantity = quantities[itemKey]?.quantity ?? 0;

  const inStock =
    variant?.inStock !== false &&
    (variant?.stock == null || Number(variant.stock) > 0);

  const hasPrice =
    variant?.price != null && Number.isFinite(Number(variant.price));

  const price = hasPrice ? Number(variant.price) : 0;
  const kitPrice = Math.round(price * (100 - discount)) / 100;

  const stockLimitReached =
    variant?.stock != null && quantity >= Number(variant.stock);

  const canAdd =
    Boolean(variant) &&
    inStock &&
    hasPrice &&
    remaining > 0 &&
    !productLimitReached &&
    !stockLimitReached;

  const shortLabel = (label = "") =>
    label.replace(/\s*\(.*\)\s*$/, "").trim() || label;

  const PILL_BASE =
    "inline-flex h-6 min-w-0 items-center justify-center rounded-full border px-2.5 font-sans text-ng-data leading-none font-semibold whitespace-nowrap transition-all duration-200 sm:h-[32px] sm:px-3";

  const PILL_SELECTED = "border-[var(--cta-navy)] bg-[#e3f1fc] text-primary";

  return (
    <article className="product-glow-card group relative isolate flex h-full min-w-0 flex-col overflow-hidden rounded-[22px] sm:rounded-[26px]">
      <div aria-hidden="true" className="product-glow-border" />

      <div className="relative z-10 flex h-full min-w-0 flex-col rounded-[20px] bg-white p-1.5 sm:rounded-[24px] sm:p-2.5">
        {/* ==========================================
          PRODUCT IMAGE
      ========================================== */}

        <div className="relative aspect-square overflow-hidden rounded-[18px] bg-[var(--ivory)] sm:rounded-[22px]">
          <Link
            href={`/products/${product.slug}`}
            aria-label={`View ${product.name}`}
            className="relative block h-full w-full"
          >
            {product.image ? (
              <Image
                src={product.image}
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
            {bogo && (
              <span className="absolute top-2 left-2 z-20 inline-flex items-center gap-1.5 rounded-lg border border-[#D8B46A]/70 bg-[#0b1c3e] px-2.5 py-1.5 font-sans text-[10px] leading-none font-bold tracking-wide text-[#F5D694] shadow-[0_3px_10px_rgba(0,0,0,0.25)] sm:top-3 sm:left-3 sm:text-[11px]">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-[#F1CA7D]" />
                BOGO DEAL
              </span>
            )}
          </Link>

          {/* VIEW COA */}

          {/* <Link
            href={`/coa?q=${encodeURIComponent(product.name)}`}
            className="text-primary absolute top-2 right-2 z-20 inline-flex items-center gap-1 rounded-full border border-[var(--hairline)] bg-white/95 px-2.5 py-1.5 text-[10px] font-semibold shadow-sm transition-colors hover:border-[#b9c9d6] hover:bg-[#e3f1fc] sm:top-3 sm:right-3 sm:px-3 sm:py-2 sm:text-xs"
          >
            View COA
            <ArrowUpRight size={12} />
          </Link> */}

          {/* ADDED BADGE */}

          {/* {quantity > 0 && (
            <span className="absolute top-2 left-2 z-20 rounded-full bg-[var(--navy)] px-2.5 py-1.5 text-[10px] leading-none font-semibold text-white shadow-sm sm:top-3 sm:left-3 sm:px-3 sm:text-xs">
              {quantity} Added
            </span>
          )} */}
        </div>

        {/* ==========================================
          PRODUCT INFORMATION
      ========================================== */}

        <div className="flex min-w-0 flex-1 flex-col px-1 pt-2 pb-1 sm:px-1.5 sm:pt-4 sm:pb-1.5">
          {/* TITLE */}

          <Link href={`/products/${product.slug}`} className="block">
            <h3 className="font-heading group-hover:text-primary text-ng-body min-h-[36px] leading-[1.25] font-medium tracking-[-0.03em] text-[var(--navy)] transition-colors sm:min-h-[42px] sm:text-base md:text-lg">
              {product.name}
            </h3>
          </Link>

          {/* ==========================================
            VARIANT SELECTOR
        ========================================== */}

          <div className="mt-1 min-h-[24px] sm:mt-0 sm:min-h-[32px]">
            {variants.length > 1 ? (
              <div className="flex min-w-0 flex-wrap items-center gap-1 sm:gap-1.5">
                {variants.map((item, index) => {
                  const selected = selectedIndex === index;

                  const unavailable =
                    item.inStock === false ||
                    (item.stock != null && Number(item.stock) < 1);

                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={unavailable}
                      onClick={() => setSelectedIndex(index)}
                      aria-pressed={selected}
                      title={item.label}
                      className={`${PILL_BASE} shrink-0 ${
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
                className={`${PILL_BASE} ${PILL_SELECTED}`}
              >
                {shortLabel(variant?.label ?? "Standard")}
              </span>
            )}
          </div>

          {/* ==========================================
            PRICE
        ========================================== */}

          <div className="mt-auto pt-2 sm:pt-3">
            <div className="flex min-h-[34px] flex-wrap items-center gap-x-2 gap-y-0.5 border-t border-[#EDF2F4] pt-2 sm:min-h-[42px] sm:pt-3">
              {hasPrice && discount > 0 && (
                <s className="text-ng-data text-[#91A3AB]">
                  <span className="sr-only">Regular price </span>
                  {formatKitPrice(price)}
                </s>
              )}

              <span className="font-sans text-[16px] font-bold text-[var(--navy)] sm:text-[19px]">
                {hasPrice ? formatKitPrice(kitPrice) : "Price pending"}
              </span>

              {hasPrice && discount > 0 && (
                <span className="text-ng-data font-bold text-[var(--gold-deep)]">
                  −{discount}%
                </span>
              )}

              {hasPrice &&
                discount === 0 &&
                variant.compareAt != null &&
                Number(variant.compareAt) > price && (
                  <span className="text-ng-data text-[#91A3AB] line-through">
                    {formatKitPrice(Number(variant.compareAt))}
                  </span>
                )}
            </div>

            {/* ==========================================
              QUANTITY CONTROLS
          ========================================== */}

            <div
              role="group"
              aria-label={`Quantity for ${product.name} ${variant?.label ?? ""}`}
              className="mt-2 flex h-9 w-full items-center justify-between gap-2 rounded-full border border-[var(--hairline)] bg-[#F4F7FA] p-0.5 sm:mt-3 sm:h-11 sm:p-1"
            >
              {/* MINUS */}

              <button
                type="button"
                disabled={quantity === 0}
                aria-label={`Remove one ${product.name} ${variant?.label}`}
                onClick={() => onRemove(itemKey)}
                className="text-primary border-primary/10 hover:border-primary/30 flex h-full w-[32%] shrink-0 items-center justify-center rounded-full border bg-white transition-all duration-200 hover:bg-[#e3f1fc] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Minus size={16} strokeWidth={2} />
              </button>

              {/* QUANTITY */}

              <span
                aria-live="polite"
                aria-atomic="true"
                className="text-primary text-ng-data flex flex-1 items-center justify-center font-sans font-bold tabular-nums"
              >
                {quantity}
              </span>

              {/* PLUS */}

              <button
                type="button"
                disabled={!canAdd}
                aria-label={`Add one ${product.name} ${variant?.label}`}
                onClick={() => onAdd(product, variant)}
                className="flex h-full w-[32%] shrink-0 items-center justify-center rounded-full bg-[linear-gradient(110deg,var(--color-primary),var(--color-secondary))] text-white shadow-sm transition-all duration-200 hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus size={16} strokeWidth={2} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
