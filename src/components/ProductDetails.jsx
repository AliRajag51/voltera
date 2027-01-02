"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronDown, Download, ExternalLink, FileText } from "lucide-react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  FileCheck2,
  FlaskConical,
  Headphones,
  LockKeyhole,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  Truck,
  ZoomIn,
  X,
  ShieldCheck,
} from "lucide-react";
import {
  PACK_OPTIONS,
  getPackage,
  getPackPrice,
  getPackTier,
  formatMoney,
} from "@/data/product-detail-config";

import { useCart } from "@/context/CartContext";
import BogoBadge from "./BogoBadge";
import BogoPrice from "./BogoPrice";
import { useCatalog } from "@/context/CatalogContext";
import CardSlider from "./CardSlider";
import ProductResearchSection from "./ProductResearchSection";
import TestingBadge from "./TestingBadge";
import LimitedSupplyBadge from "./LimitedSupplyBadge";
import { isSkinCare } from "@/lib/skin-care";
import { isAccessory } from "@/lib/accessory";
import { PROMO_NAME, PROMO_PERCENT, promoLive, promoPrice } from "@/lib/promo";
import { categoryLabel, formOverride } from "@/lib/product-form";
import { trackViewItem } from "@/lib/tracking";
import WaitlistButton from "./WaitlistButton";
import ShipTodayTimer from "./ShipTodayTimer";

const money = (value) => formatMoney(Number(value) || 0);

function Gallery({ product, variant, variantImage }) {
  // The selected strength's image leads, as on Nextgen.
  const lead = variantImage || product.image;
  const images = useMemo(
    () => [...new Set([lead, ...(product.gallery || [])].filter(Boolean))],
    [lead, product.gallery],
  );
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);

  useEffect(() => {
    setActive(0);
    setZoom(false);
  }, [product.slug, lead]);

  useEffect(() => {
    if (!zoom) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const close = (event) => event.key === "Escape" && setZoom(false);
    window.addEventListener("keydown", close);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", close);
    };
  }, [zoom]);

  const current = images[active] || images[0];

  return (
    <div className="w-full min-w-0">
      {/* MAIN PRODUCT IMAGE */}

      <div className="relative h-[350px] w-full overflow-hidden rounded-[26px] bg-[var(--ivory)] sm:h-130 lg:h-160">
        {current ? (
          <Image
            key={current}
            src={current}
            alt={product.name}
            fill
            priority
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 600px"
            className="object-fill transition-transform duration-700 ease-out hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <FlaskConical size={80} className="text-primary/25" />
          </div>
        )}
        <BogoBadge
          product={product}
          variant={variant}
          className="absolute top-4 left-4 z-10 px-3! py-2! text-[12px]! sm:top-5 sm:left-5"
        />
      </div>

      {/* PRODUCT THUMBNAILS */}

      {images.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-3">
          {images.map((src, index) => (
            <button
              key={src}
              type="button"
              aria-label={`View image ${index + 1}`}
              aria-pressed={active === index}
              onClick={() => setActive(index)}
              className={`relative h-[76px] w-[76px] overflow-hidden rounded-xl border-2 bg-[var(--ivory)] transition-colors ${
                active === index
                  ? "border-primary"
                  : "hover:border-primary/30 border-transparent"
              }`}
            >
              <Image
                src={src}
                alt=""
                fill
                sizes="76px"
                className="object-contain p-2"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Strengths({ variants, index, setIndex, price, was = null, bogoPrice = null, hideOptions = false, optionLabel = "Select Strength", sale = false }) {
  return (
    <div>
      <span className={`text-ng-data mb-3 block font-semibold text-[#29232D] ${hideOptions ? "hidden" : ""}`}>
        {optionLabel}
      </span>

      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-4">
        <div className={`flex flex-wrap gap-2.5 ${hideOptions ? "hidden" : ""}`}>
          {variants.map((variant, i) => {
            const selected = i === index;
            const soldOut = variant.inStock === false;

            return (
              <button
                key={variant.id || i}
                type="button"
                aria-pressed={selected}
                onClick={() => setIndex(i)}
                className={`inline-flex h-10 min-w-[72px] items-center justify-center rounded-full border px-4 font-sans text-[14px] font-semibold transition-colors duration-150 sm:h-11 sm:text-[15px] ${
                  selected
                    ? "border-primary bg-primary text-white shadow-[0_10px_20px_-14px_rgba(21,46,77,0.6)]"
                    : "hover:border-primary hover:text-primary border-[var(--hairline)] bg-white text-[#3a4652]"
                } ${soldOut && !selected ? "opacity-50" : ""}`}
              >
                {variant.label}
                {soldOut && (
                  <span className="text-ng-label ml-1.5 font-normal">
                    (Coming soon)
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {bogoPrice != null ? (
          <BogoPrice price={bogoPrice} size="lg" />
        ) : (
          <p className={`font-heading text-[clamp(26px,2.4vw,34px)] leading-none font-semibold tabular-nums ${sale ? "text-[#8f1b2c]" : "text-primary"}`}>
            {was && <s className="text-muted mr-2.5 text-[0.62em] font-normal">{was}</s>}
            {price}
          </p>
        )}
      </div>
    </div>
  );
}

function Packs({
  product,
  strength,
  price,
  selectedPack,
  setSelectedPack,
  stock,
  quantity = 1,
}) {
  const pack = getPackage(product);

  // Tier one is a single one at the regular price (no invented discount);
  // the bundle tiers come from PACK_OPTIONS.
  const tiers = [
    { quantity: null, label: `1 ${pack.unit}`, discountPercent: 0, bottles: 1 },
    ...PACK_OPTIONS.map((option, i) => ({
      ...option,
      label: `${option.range} ${pack.unit}s`,
      bottles: i === 0 ? 3 : 5,
    })),
  ];
  const badges = ["Standard", "Popular", "Best value"];

  return (
    <section aria-labelledby="packs-title">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2
          id="packs-title"
          className="font-heading text-primary text-[clamp(22px,2vw,26px)] leading-tight font-semibold tracking-[-0.02em]"
        >
          Bundle &amp; Save
        </h2>
      </div>

      <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
        {tiers.map((tier, index) => {
          const selected = (selectedPack ?? null) === tier.quantity;
          const unavailable = (tier.quantity ?? 1) > stock;
          const isBest = index === tiers.length - 1;
          const unit =
            Math.round(price * (1 - tier.discountPercent / 100) * 100) / 100;
          // The total and saving at the quantity chosen when it is in this
          // tier, otherwise at the tier's first quantity (1, 5 or 10).
          const min = tier.quantity ?? 1;
          const next = tiers[index + 1]?.quantity ?? Infinity;
          const tierQty = quantity >= min && quantity < next ? quantity : min;
          const tierTotal = getPackPrice(price, tierQty, tier.discountPercent);
          const saved = Math.round((price * tierQty - tierTotal) * 100) / 100;

          return (
            <button
              key={tier.label}
              type="button"
              disabled={unavailable}
              aria-pressed={selected}
              onClick={() =>
                setSelectedPack(selected || tier.quantity == null ? null : tier.quantity)
              }
              className={`pack-tier group relative flex min-w-0 flex-col items-center rounded-[16px] border px-1.5 pt-7 pb-4 text-center transition-[border-color,background-color,box-shadow,transform] duration-150 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40 sm:px-3 ${
                selected
                  ? "pack-tier--selected border-[var(--navy)] text-white"
                  : "border-[var(--hairline)] bg-white text-primary hover:border-[#b9c9d6]"
              }`}
            >
              <span
                className={`text-ng-label absolute -top-3 left-1/2 flex h-6 -translate-x-1/2 items-center rounded-[999px] px-3 font-bold tracking-[0.12em] whitespace-nowrap uppercase ${
                  isBest
                    ? "pack-chip"
                    : index === 1
                      ? "bg-primary text-white"
                      : "border border-[var(--hairline)] bg-white text-[#3a4652]"
                }`}
              >
                {badges[index] ?? "Save more"}
              </span>

              {selected && (
                <span className="absolute top-2.5 right-2.5 grid size-5 place-items-center rounded-[999px] bg-[var(--gold-light)] text-[var(--navy-deep)]">
                  <Check size={13} strokeWidth={3} aria-hidden="true" />
                </span>
              )}

              <span className="relative flex h-[68px] w-full items-center justify-center sm:h-[84px]">
                {Array.from({ length: tier.bottles }).map((_, i) => (
                  <span
                    key={i}
                    className="absolute bottom-0 h-full w-[30px] sm:w-[38px]"
                    style={{
                      left: `calc(50% + ${(i - (tier.bottles - 1) / 2) * 11}px)`,
                      transform: "translateX(-50%)",
                      zIndex: tier.bottles - Math.abs(i - (tier.bottles - 1) / 2) * 2,
                    }}
                  >
                    <Image
                      src={pack.image}
                      alt=""
                      fill
                      sizes="40px"
                      className="object-contain drop-shadow-[0_4px_5px_rgba(1,17,59,0.25)]"
                    />
                  </span>
                ))}
              </span>

              <span className="font-heading mt-3 text-ng-body leading-tight font-semibold sm:text-[17px]">
                {tier.label}
              </span>

              <span
                className={`text-ng-label mt-2 rounded-[999px] px-2.5 py-1 font-bold tracking-[0.06em] uppercase ${
                  selected
                    ? "bg-white/12 text-[var(--gold-light)]"
                    : tier.discountPercent > 0
                      ? "bg-[#e3f1fc] text-primary"
                      : "bg-[var(--mist-light)] text-muted"
                }`}
              >
                {tier.discountPercent > 0
                  ? `Save ${tier.discountPercent}%`
                  : "Regular price"}
              </span>

              <span className="font-heading mt-3 text-[18px] leading-none font-bold tabular-nums sm:text-[22px]">
                {formatMoney(unit)}
              </span>

              <span
                className={`text-ng-label mt-1.5 ${selected ? "text-white/70" : "text-muted"}`}
              >
                {tier.discountPercent > 0 ? (
                  <>
                    per {pack.unit.toLowerCase()} ·{" "}
                    <s className="opacity-80">{formatMoney(price)}</s>
                  </>
                ) : (
                  `per ${pack.unit.toLowerCase()}`
                )}
              </span>

              <span
                className={`mt-2.5 w-full border-t pt-2 font-sans text-[12px] leading-snug tabular-nums sm:text-[13px] ${
                  selected
                    ? "border-white/15 text-white/85"
                    : "border-[var(--hairline)] text-[#3a4652]"
                }`}
              >
                {tierQty} for <strong>{formatMoney(tierTotal)}</strong>
              </span>

              {saved > 0 && (
                <span
                  className={`mt-1 font-sans text-[12px] font-bold tabular-nums sm:text-[13px] ${
                    selected ? "text-[var(--gold-light)]" : "text-[#1d7a4f]"
                  }`}
                >
                  You save {formatMoney(saved)}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function Quantity({ value, onChange, max = 99 }) {
  return (
    <div className="flex h-10 w-[100px] items-center justify-between rounded-full border border-[#E6DCE8] bg-white px-1 sm:h-13 sm:w-[112px]">
      <button
        type="button"
        aria-label="Decrease quantity"
        disabled={value <= 1}
        onClick={() => onChange(Math.max(1, value - 1))}
        className="text-primary hover:bg-primary-soft grid size-7 shrink-0 place-items-center rounded-full transition-colors disabled:opacity-30 sm:size-8"
      >
        <Minus size={14} />
      </button>

      <span className="font-heading text-primary text-ng-data font-semibold">
        {value}
      </span>

      <button
        type="button"
        aria-label="Increase quantity"
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        className="text-primary hover:bg-primary-soft grid size-7 shrink-0 place-items-center rounded-full transition-colors disabled:opacity-30 sm:size-8"
      >
        <Plus size={14} />
      </button>
    </div>
  );
}

function Assurance({ product }) {
  const rows = [
    {
      icon: Package,
      title: "Secure Packaging",
      description: "Carefully packed for delivery.",
    },
    {
      icon: Truck,
      title: "Reliable Shipping",
      description: "Options shown at checkout.",
    },
    {
      icon: FileCheck2,
      title: "Documentation",
      description: product.coa
        ? "Certificate available."
        : "Available on request.",
      href: product.coa || "/contact",
      external: Boolean(product.coa),
    },
    {
      icon: Headphones,
      title: "Customer Support",
      description: "We're here to help.",
      href: "/contact",
    },
  ];

  return (
    <section aria-label="Product services" className="mt-5">
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        {rows.map((row) => {
          const Icon = row.icon;

          const content = (
            <div className="flex min-w-0 items-start gap-2.5">
              <span className="text-primary flex size-8 shrink-0 items-center justify-center rounded-lg border border-[#D0EAF0] bg-white sm:size-9">
                <Icon size={17} strokeWidth={1.7} />
              </span>

              <div className="min-w-0 flex-1">
                <h3 className="font-heading text-primary text-ng-data leading-5 font-semibold">
                  {row.title}
                </h3>

                <p className="mt-0.5 text-ng-data leading-[1.5] text-[#68818D]">
                  {row.description}
                </p>
              </div>
            </div>
          );

          const className =
            "block min-w-0 rounded-xl border border-[#D7EAF0] bg-[linear-gradient(135deg,#FFFFFF_0%,#EFF9FB_100%)] p-3 transition-colors duration-200 hover:border-[#B8DCE6] sm:p-3.5";

          if (row.href) {
            return row.external ? (
              <a
                key={row.title}
                href={row.href}
                target="_blank"
                rel="noopener noreferrer"
                className={className}
                aria-label={row.title}
              >
                {content}
              </a>
            ) : (
              <Link
                key={row.title}
                href={row.href}
                className={className}
                aria-label={row.title}
              >
                {content}
              </Link>
            );
          }

          return (
            <article key={row.title} className={className}>
              {content}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function ProductAccordion({ title, children }) {
  return (
    <details className="group border-b border-[#EEE7EF]">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 marker:hidden [&::-webkit-details-marker]:hidden">
        <span className="font-heading text-primary text-[16px] font-semibold sm:text-[17px]">
          {title}
        </span>

        <span className="text-primary bg-primary-soft flex size-9 shrink-0 items-center justify-center rounded-full">
          <ChevronDown
            size={18}
            className="transition-transform duration-300 group-open:rotate-180"
          />
        </span>
      </summary>

      <div className="pb-6 text-ng-body leading-7 text-[#756B78]">{children}</div>
    </details>
  );
}

export default function ProductDetails({ product, fromKit = false }) {
  const variants = product.variants || [];

  const [variantIndex, setVariantIndex] = useState(product.defaultVariant ?? 0);
  const [quantity, setQuantity] = useState(1);
  const [cartMessage, setCartMessage] = useState("");

  const addToCartRef = useRef(null);
  const [showStickyCart, setShowStickyCart] = useState(false);

  useEffect(() => {
    const button = addToCartRef.current;
    if (!button) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const passedButton = entry.boundingClientRect.bottom <= 0;
        setShowStickyCart(!entry.isIntersecting && passedButton);
      },
      { threshold: 0 },
    );

    observer.observe(button);

    return () => observer.disconnect();
  }, []);

  const { addItem, kitOffers } = useCart();
  // Bundle & Save: for shoppers who get it, never on research supplies, and not
  // shown to someone who is building a kit.
  // Not on skin care (Amir, Dec 23).
  const bundlesOffered = kitOffers && product.form !== "supplies" && !isSkinCare(product) && !fromKit;

  useEffect(() => {
    setVariantIndex(product.defaultVariant ?? 0);
    setQuantity(1);
    setCartMessage("");
  }, [product.slug, product.defaultVariant]);

  useEffect(() => {
    if (!cartMessage) return;

    const id = setTimeout(() => setCartMessage(""), 3500);

    return () => clearTimeout(id);
  }, [cartMessage]);

  const variant = variants[variantIndex] || variants[0];
  // A Daily Drop is already at its lowest price: no bundle discount on top.
  const bundles = bundlesOffered && !variant?.dailyDrop;

  // One view_item per product page, with the variant shown first.
  const viewedSlug = useRef(null);
  useEffect(() => {
    if (!product.slug || viewedSlug.current === product.slug) return;
    viewedSlug.current = product.slug;
    trackViewItem({ product, variant: variants[product.defaultVariant ?? 0] || variants[0] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.slug]);

  // The quantity alone decides the bundle tier: 5 to 9, or 10 and up.
  const pack = getPackTier(quantity, bundles);
  const selectedPack = pack?.quantity ?? null;

  const unitPrice = Number(variant?.price ?? 0);
  const hasPrice = variant?.price != null && Number.isFinite(unitPrice);

  const discountPercent = pack?.discountPercent ?? 0;

  const { isBogo } = useCatalog();
  const bogo = hasPrice && isBogo(product, variant);

  const totalPrice = getPackPrice(unitPrice, quantity, discountPercent);

  const totalBottles = quantity;

  const stock =
    variant?.stock == null ? Infinity : Math.max(0, Number(variant.stock));

  const maxQuantity = Math.min(99, stock);

  const canAdd =
    hasPrice &&
    variant?.inStock !== false &&
    quantity >= 1 &&
    quantity <= maxQuantity;

  // Product-specific values only. A value WooCommerce does not hold shows as
  // "—" — never another compound's CAS number, weight or formula.
  const FORM_LABELS = {
    lyophilized: "Lyophilised powder",
    "complex-elixirs": "Liquid formulation",
    sprays: "Spray",
    supplies: "Research supply",
  };
  const specifications = {
    casNumber: product.specifications?.casNumber ?? "—",

    molecularWeight: product.specifications?.molecularWeight ?? "—",

    molecularFormula: product.specifications?.molecularFormula ?? "—",

    strengths:
      product.specifications?.strengths ??
      (product.variants?.map((v) => v.label).filter(Boolean).join(" · ") ||
        variant?.label ||
        "—"),

    form: product.specifications?.form ?? formOverride(product) ?? FORM_LABELS[product.form] ?? "—",

    container: product.specifications?.container ?? getPackage(product).container,

    intendedUse:
      product.specifications?.intendedUse ?? "In-vitro research only",
  };

  const specificationRows = [
    {
      label: "CAS Number",
      value: specifications.casNumber,
    },
    {
      label: "Molecular Weight",
      value: specifications.molecularWeight,
    },
    {
      label: "Molecular Formula",
      value: specifications.molecularFormula,
    },
    {
      label: "Strengths",
      // Skin care has no strengths (no "Standard" label).
      value: isSkinCare(product) ? null : specifications.strengths,
    },
    {
      label: "Form",
      value: specifications.form,
    },
    {
      label: "Container",
      value: specifications.container,
    },
    {
      label: "Intended Use",
      value: specifications.intendedUse,
    },
  ];

  const skinCare = isSkinCare(product);
  const accessory = isAccessory(product);
  const promoOn = hasPrice && !variant?.dailyDrop && promoLive();

  const changeVariant = (index) => {
    setVariantIndex(index);
    setQuantity(selectedPack ?? 1);
  };

  const changePack = (size) => setQuantity(size ?? 1);
  const handleAddToCart = async () => {
    if (!variant || !canAdd) {
      setCartMessage("Selected quantity is unavailable.");
      return;
    }

    try {
      await addItem(product, variant, quantity);

      setCartMessage("");
    } catch (error) {
      setCartMessage(error?.message || "Unable to add product to cart.");
    }
  };

  return (
    <main className="min-h-screen bg-white">
      <section className="pt-28 pb-12 sm:pt-32 lg:pt-36 lg:pb-16">
        <div className="page-shell">
          <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:gap-10">
            <div className="min-w-0 lg:sticky lg:top-[110px] lg:self-start">
              <Gallery product={product} variant={variant} variantImage={variant?.image} />
            </div>

            <div className="min-w-0">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="bg-secondary size-1.5 rounded-full" />

                <span className="text-secondary-dark font-sans text-ng-label font-bold tracking-[0.15em] uppercase">
                  {categoryLabel(product) || "Research Compound"}
                </span>
              </div>

              <header>
                <h1 className="font-heading text-primary text-[clamp(28px,3.2vw,45px)] leading-[1.12] font-semibold tracking-[-0.025em]">
                  {product.name}
                </h1>
                <LimitedSupplyBadge slug={product.slug} className="mt-3 px-3! py-2! text-[12px]!" />
              </header>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {[
                  {
                    icon: FlaskConical,
                    label: "PURITY > 99%",
                    style:
                      "border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100",
                  },
                  {
                    icon: FileCheck2,
                    label: "Lot-linked COA",
                    style:
                      "border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
                  },
                  {
                    icon: ShieldCheck,
                    label: "Research use only",
                    style:
                      "border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200",
                  },
                ]
                  .filter(({ label }) => !(skinCare || accessory) || label === "Research use only")
                  .map(({ icon: Icon, label, style }) => (
                  <span
                    key={label}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 font-sans text-ng-data font-semibold whitespace-nowrap shadow-sm transition-colors duration-300 ${style}`}
                  >
                    <Icon
                      size={15}
                      strokeWidth={1.8}
                      aria-hidden="true"
                      className="shrink-0"
                    />

                    {label}
                  </span>
                ))}
              </div>

              {!skinCare && !accessory && <TestingBadge className="mt-6" />}

              <div className="border-primary/10 mt-6 border-t pt-5">
                <Strengths
                  variants={variants}
                  index={variantIndex}
                  setIndex={changeVariant}
                  // New Year sale: the sale price with the retail price struck through, as on the catalog cards (client, 2027-01-02).
                  price={hasPrice ? money(promoOn ? promoPrice(totalPrice) : totalPrice) : "Unavailable"}
                  was={variant?.dailyDrop ? money(variant.compareAt * quantity) : promoOn ? money(totalPrice) : null}
                  sale={promoOn}
                  bogoPrice={bogo ? unitPrice : null}
                  hideOptions={skinCare}
                  optionLabel={accessory ? "Select Color" : "Select Strength"}
                />
                {promoOn && (
                  <p className="mt-3 inline-flex items-center gap-2 font-sans text-[13.5px] font-semibold text-[#7a4b00]">
                    <span className="rounded-full bg-[#FFF4DC] px-2.5 py-1 font-bold">{PROMO_PERCENT}% off</span>
                    {PROMO_NAME}, applied automatically at checkout
                  </p>
                )}
                {variant?.dailyDrop && (
                  <p className="mt-3 font-sans text-[14px] leading-[1.55] font-semibold text-[#8f1b2c]">
                    Today’s Daily Drop price, locked in until midnight Central. Excluded from BOGO,
                    coupon codes and bundle tier pricing.
                  </p>
                )}
              </div>

              {bundles && (
                <div className="pack-panel relative isolate mt-7 overflow-hidden rounded-[20px] border border-[var(--hairline)] px-3.5 pt-5 pb-5 sm:px-6 sm:pt-6 sm:pb-6">
                  <Packs
                    product={product}
                    strength={variant?.label}
                    price={unitPrice}
                    selectedPack={selectedPack}
                    setSelectedPack={changePack}
                    stock={variant?.inStock === false ? 0 : stock}
                    quantity={quantity}
                  />
                </div>
              )}

              <div className="mt-6">
                {variant?.inStock === false ? (
                  <WaitlistButton productId={variant.id} productName={`${product.name}${variant.label ? ` ${variant.label}` : ""}`} />
                ) : (
                <div className="flex w-full min-w-0 items-center gap-2 sm:gap-3">
                  <div className="shrink-0">
                    <Quantity
                      value={quantity}
                      onChange={setQuantity}
                      max={maxQuantity}
                    />
                  </div>

                  <button
                    ref={addToCartRef}
                    type="button"
                    disabled={!canAdd}
                    onClick={handleAddToCart}
                    className="btn-primary h-10 min-w-0 flex-1 gap-2 px-3 text-ng-data whitespace-nowrap sm:h-[52px] sm:gap-3 sm:px-4"
                  >
                    <ShoppingBag size={17} strokeWidth={1.8} />

                    <span>{canAdd ? "Add to Cart" : "Unavailable"}</span>

                    {canAdd && (
                      <>
                        <span
                          aria-hidden="true"
                          className="h-4 w-px shrink-0 bg-white/30"
                        />

                        <span className="font-bold tabular-nums">
                          {money(totalPrice)}
                        </span>
                      </>
                    )}
                  </button>
                </div>
                )}

                {variant?.inStock !== false && <ShipTodayTimer className="mt-3" />}

                {cartMessage && (
                  <p
                    role="status"
                    className="border-primary/10 bg-primary-soft text-primary mt-3 rounded-xl border px-4 py-3 font-sans text-ng-data font-semibold"
                  >
                    {cartMessage}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="border-primary/10 mt-12 border-t pt-10 lg:mt-16">
            <ProductResearchSection
              product={product}
              specificationRows={specificationRows}
            />
          </div>
        </div>
      </section>

      <CardSlider currentProduct={product} />

      <div
        className={`border-primary/10 fixed inset-x-0 bottom-0 z-40 border-t bg-white/95 px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+12px)] shadow-[0_-8px_30px_rgba(1,17,59,0.08)] backdrop-blur-xl transition-all duration-300 lg:hidden ${
          showStickyCart
            ? "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-full opacity-0"
        }`}
        inert={!showStickyCart}
      >
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-muted truncate font-sans text-ng-data">
              {variant?.label} · {totalBottles} bottles
            </p>

            <p className="font-heading text-primary text-xl">
              {hasPrice ? money(totalPrice) : "Unavailable"}
            </p>
          </div>

          <button
            type="button"
            disabled={!canAdd}
            onClick={handleAddToCart}
            className="btn-primary h-12 shrink-0 gap-2 px-4 text-ng-data sm:gap-3 sm:px-5"
          >
            <ShoppingBag size={17} strokeWidth={1.8} />

            <span>{canAdd ? "Add to Cart" : "Unavailable"}</span>

            {canAdd && (
              <>
                <span
                  aria-hidden="true"
                  className="h-4 w-px shrink-0 bg-white/30"
                />

                <span className="font-bold tabular-nums">
                  {money(totalPrice)}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </main>
  );
}
