"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Check, LoaderCircle, ShoppingCart } from "lucide-react";
import { getCutout } from "@/data/cutouts";
import BogoBadge from "@/components/BogoBadge";
import BogoPrice from "@/components/BogoPrice";
import { useCatalog } from "@/context/CatalogContext";
import { useCart } from "@/context/CartContext";

// The three GLP best sellers, in the order they appear as tiles.
// WooCommerce slugs.
const GLP_SLUGS = ["vls-3rt", "vls-2-trz", "vls-3rt-elora"];


const formatPrice = (value) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    Number(value),
  );

// The short code shown big on each tile: "VLS-3RT" -> "3RT". A blend's full name
// is too long for that, so it gets a short one.
const SYMBOLS = { "vls-3rt-elora": "3RT + Elora" };
const symbolFor = (record) =>
  SYMBOLS[record.slug] ?? record.name.replace(/^VLS-/i, "");

export default function PeptideIndex() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [variantIndex, setVariantIndex] = useState(0);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const { addItem } = useCart();
  const { getProductBySlug, isBogo } = useCatalog();
  const records = GLP_SLUGS.map(getProductBySlug).filter(Boolean);

  if (records.length < 2) return null;

  const active = records[activeIndex];
  const variant = active.variants[variantIndex] ?? active.variants[0];
  const hasDiscount =
    variant.compareAt != null && Number(variant.compareAt) > Number(variant.price);
  const savePercent = hasDiscount
    ? Math.round((1 - variant.price / variant.compareAt) * 100)
    : 0;

  const activate = (index) => {
    if (index === activeIndex) return;
    setActiveIndex(index);
    setVariantIndex(Math.max(0, records[index].variants.findIndex((entry) => entry.dailyDrop)));
    setAdded(false);
  };

  const handleAdd = async () => {
    if (adding || variant.inStock === false) return;
    setAdding(true);
    try {
      await addItem(active, variant, 1);
      setAdded(true);
      window.setTimeout(() => setAdded(false), 2000);
    } catch (error) {
      console.error("Unable to add product to cart:", error);
    } finally {
      setAdding(false);
    }
  };

  return (
    <section
      id="peptide-index"
      aria-labelledby="peptide-index-title"
      className="pidx relative isolate overflow-hidden px-4 py-14 text-white sm:px-6 md:py-20 lg:px-8"
    >
      <span aria-hidden="true" className="pidx-top-rule" />
      <span aria-hidden="true" className="pidx-wash pidx-wash--right" />
      <span aria-hidden="true" className="pidx-wash pidx-wash--left" />

      <div className="relative mx-auto max-w-7xl">
        <header className="mb-5 md:mb-8">
          <h2
            id="peptide-index-title"
            className="font-heading text-[clamp(32px,4.5vw,58px)] leading-[1.04] font-medium tracking-[-0.035em]"
          >
            The peptide index,
            <br />
            <span className="pidx-gold-text">made measurable.</span>
          </h2>
        </header>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:gap-6">
          {/* Record tiles */}
          <div className="flex min-w-0 flex-col">
            <div className="pidx-records-head">
              <span>Compound records</span>
              <span>
                <span className="lg:hidden">Tap to inspect</span>
                <span className="hidden lg:inline">Hover or tap to inspect</span>
              </span>
            </div>

            <div role="group" aria-label="GLP best sellers" className="grid grid-cols-3 gap-2.5 sm:gap-[15px] lg:flex-1">
              {records.map((record, index) => {
                const isActive = index === activeIndex;
                const from = Math.min(...record.variants.map((item) => item.price));

                return (
                  <button
                    key={record.slug}
                    type="button"
                    aria-pressed={isActive}
                    aria-label={`${record.name}, from ${formatPrice(from)}`}
                    onClick={() => activate(index)}
                    onFocus={() => activate(index)}
                    onPointerEnter={(event) => {
                      if (event.pointerType === "mouse") activate(index);
                    }}
                    className={`pidx-tile ${isActive ? "is-active" : ""}`}
                  >
                    <span aria-hidden="true" className="pidx-tile-rule" />

                    <span className="pidx-tile-row">
                      <span>{String(index + 1).padStart(2, "0")}</span>
                      <span className="hidden sm:inline">GLP</span>
                    </span>

                    <span className="pidx-tile-vial hidden sm:flex" aria-hidden="true">
                      <Image
                        src={getCutout(record.slug, record.image)}
                        alt=""
                        width={444}
                        height={916}
                        sizes="(min-width: 1024px) 160px, 80px"
                        className="h-full w-auto object-contain"
                      />
                    </span>

                    <span className="pidx-tile-symbol">{symbolFor(record)}</span>
                    <span className="pidx-tile-name">{record.name}</span>
                    <span className="pidx-tile-from">
                      From <strong>{formatPrice(from)}</strong>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Inspector */}
          <article aria-live="polite" className="pidx-inspector">
            <div className="pidx-inspector-bar">
              <span>Selected compound</span>
              <span className="font-mono">{active.name}</span>
            </div>

            <div className="pidx-stage" key={`${active.slug}-stage`}>
              <BogoBadge product={active} variant={variant} className="absolute top-4 left-4 z-10" />
              <span aria-hidden="true" className="pidx-watermark">
                {symbolFor(active).split(" ")[0]}
              </span>
              <span aria-hidden="true" className="pidx-pedestal" />
              <Image
                src={getCutout(active.slug, active.image)}
                alt={`Voltera Sciences ${active.name} vial`}
                width={444}
                height={916}
                sizes="(min-width: 1024px) 150px, 120px"
                className="pidx-vial"
              />
            </div>

            <div className="pidx-record" key={active.slug}>
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-heading text-[24px] leading-none font-medium tracking-[-0.02em] sm:text-[28px]">
                  {active.name}
                </h3>
                <span className="pidx-stock">
                  <span aria-hidden="true" />
                  In stock
                </span>
              </div>

              <p className="mt-4 text-[11px] font-semibold tracking-[0.14em] text-white/50 uppercase">
                Strength
              </p>
              <div role="group" aria-label={`Choose strength for ${active.name}`} className="mt-2 flex flex-wrap gap-1.5">
                {active.variants.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={index === variantIndex}
                    onClick={() => setVariantIndex(index)}
                    className={`pidx-pill ${index === variantIndex ? "is-selected" : ""}`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="mt-5 flex items-end justify-between gap-3 border-t border-white/10 pt-4">
                {isBogo(active, variant) && variant?.price != null ? (
                  <BogoPrice price={variant.price} size="md" dark />
                ) : (
                <div>
                  {hasDiscount && (
                    <span className="block text-[12px] text-white/40 line-through">
                      {formatPrice(variant.compareAt)}
                    </span>
                  )}
                  <strong className="font-heading mt-1 block text-[28px] leading-none font-semibold tracking-[-0.02em]">
                    {formatPrice(variant.price)}
                  </strong>
                </div>
                )}
                {savePercent > 0 && <span className="pidx-save">Save {savePercent}%</span>}
              </div>

              <div className="mt-5 grid grid-cols-[minmax(0,1fr)_auto] gap-2.5">
                <button
                  type="button"
                  onClick={handleAdd}
                  disabled={adding}
                  aria-busy={adding}
                  className={`pidx-add ${added ? "is-added" : ""}`}
                >
                  {adding ? (
                    <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
                  ) : added ? (
                    <Check size={17} strokeWidth={2.6} aria-hidden="true" />
                  ) : (
                    <ShoppingCart size={17} strokeWidth={2} aria-hidden="true" />
                  )}
                  {adding ? "Adding…" : added ? "Added to cart" : "Add to cart"}
                </button>

                <Link href={`/products/${active.slug}`} className="pidx-view">
                  View
                  <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
