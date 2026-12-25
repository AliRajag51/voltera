"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  LoaderCircle,
  ArrowRight,
  Check,
  Minus,
  PackageCheck,
  Plus,
  Trash2,
  X,
} from "lucide-react";

import { formatCartMoney, useCart, useViewCart } from "@/context/CartContext";
import { useProducts } from "@/context/CatalogContext";
import CartKit from "@/components/cart/CartKit";
import CheckoutButton from "@/components/cart/CheckoutButton";
import GiftLadder, { GiftLineControls } from "@/components/cart/GiftLadder";
import DailyDropBadge from "@/components/DailyDropBadge";
import LimitedSupplyBadge from "@/components/LimitedSupplyBadge";
import ShipTodayTimer from "@/components/ShipTodayTimer";

/* ---------------------------------------------------------------------------
   The cart, laid out as a manifest: a plate listing every line on the left and
   a sticky summary plate on the right, with an "Also available" rail beneath.
   --------------------------------------------------------------------------- */

const stamp =
  "font-sans text-[11px] font-semibold tracking-[0.14em] text-muted uppercase";

const plate =
  "relative rounded-[22px] border border-primary/10 bg-white p-5 shadow-[0_15px_45px_rgba(1,17,59,0.06)] sm:p-7";

function PlateTitle({ children }) {
  return (
    <h2 className="font-heading text-primary m-0 text-[22px] font-semibold tracking-[-0.03em] sm:text-[26px]">
      {children}
    </h2>
  );
}

function DatumRule({ className = "" }) {
  return (
    <span
      aria-hidden="true"
      className={`border-primary/10 flex h-px w-full items-center border-t ${className}`}
    >
      <span className="h-0.5 w-10 shrink-0 bg-[var(--gold)]" />
    </span>
  );
}

/* -- the free-shipping gauge ------------------------------------------------ */

function ShippingGauge() {
  const {
    remaining,
    freeShippingProgress,
    qualifiesForFreeShipping,
    freeShippingThreshold,
  } =
    useCart();

  const percent = qualifiesForFreeShipping
    ? 100
    : Math.max(0, Math.min(100, Math.round(freeShippingProgress)));

  return (
    <section
      aria-label="Free shipping progress"
      className="border-primary/10 rounded-[18px] border bg-[var(--mist-light)] p-4"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={`mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full ${
            qualifiesForFreeShipping
              ? "bg-[var(--gold-light)] text-[var(--navy)]"
              : "bg-[#FFF8EC] text-[var(--gold-deep)]"
          }`}
        >
          {qualifiesForFreeShipping ? (
            <Check aria-hidden="true" className="size-4" strokeWidth={2.5} />
          ) : (
            <PackageCheck
              aria-hidden="true"
              className="size-4"
              strokeWidth={2}
            />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-primary m-0 text-[15px] leading-[1.5]">
            {qualifiesForFreeShipping ? (
              <>This order ships free.</>
            ) : (
              <>
                <strong className="font-semibold tabular-nums">
                  {formatCartMoney(remaining)}
                </strong>{" "}
                to free shipping.
              </>
            )}
          </p>

          <p className={`mt-1 m-0 ${stamp}`}>
            Threshold{" "}
            <span className="tabular-nums">
              {formatCartMoney(freeShippingThreshold)}
            </span>
          </p>

          <div
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={percent}
            role="progressbar"
            className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--navy-wash)]"
          >
            <span
              className="block h-full rounded-full bg-[var(--gold)] transition-[width] duration-500 motion-reduce:transition-none"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

/* -- the coupon field --------------------------------------------------------
   WooCommerce validates the code; its refusal is shown beside the input. */

function CouponField() {
  const { coupons, applyCoupon, removeCoupon, busy } = useCart();
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");

  async function submit(event) {
    event.preventDefault();
    const trimmed = code.trim();
    if (!trimmed || busy) return;
    setMessage("");
    try {
      await applyCoupon(trimmed);
      setCode("");
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <div>
      <form className="flex flex-wrap items-center gap-2" onSubmit={submit}>
        <label className="sr-only" htmlFor="cart-coupon">
          Discount code
        </label>
        <input
          id="cart-coupon"
          autoComplete="off"
          maxLength={60}
          value={code}
          onChange={(event) => setCode(event.target.value)}
          placeholder="Discount code"
          className="border-primary/15 text-primary h-11 min-w-0 flex-1 rounded-full border bg-white px-4 text-[15px] outline-none transition-colors placeholder:text-[#91a3ab] focus:border-[var(--gold)]"
        />
        <button
          type="submit"
          disabled={busy || !code.trim()}
          className="border-primary/15 text-primary inline-flex h-11 items-center justify-center rounded-full border bg-white px-5 font-sans text-[12px] font-semibold transition-colors hover:border-[var(--gold)] hover:bg-[#FFF8EC] disabled:opacity-40"
        >
          {busy ? "Checking" : "Apply"}
        </button>
      </form>

      {message && (
        <p role="status" className="mt-2 text-[13px] font-medium text-red-600">
          {message}
        </p>
      )}

      {coupons.length > 0 && (
        <ul className="m-0 mt-3 flex list-none flex-wrap gap-2 p-0">
          {coupons.map((coupon) => (
            <li key={coupon.code}>
              <span className="inline-flex items-center gap-2 rounded-full bg-[#FFF8EC] px-3 py-1 font-sans text-[12px] font-semibold text-[var(--gold-deep)]">
                <span className="uppercase">{coupon.code}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">−{formatCartMoney(coupon.discount)}</span>
                <button
                  type="button"
                  aria-label={`Remove discount code ${coupon.code}`}
                  disabled={busy}
                  onClick={() => removeCoupon(coupon.code).catch(() => {})}
                  className="inline-flex size-4 items-center justify-center rounded-full hover:text-[var(--navy)]"
                >
                  <X aria-hidden="true" className="size-3" strokeWidth={2.5} />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* -- one manifest line ------------------------------------------------------ */

function ManifestLine({ item }) {
  const { updateQuantity, removeItem } = useCart();

  const quantity = item.quantity;
  const atLimit = item.maxStock != null && quantity >= item.maxStock;
  const unitPrice = Number.isFinite(Number(item.unitPrice))
    ? Number(item.unitPrice)
    : null;

  return (
    <li
      aria-busy={item.removing || undefined}
      inert={item.removing}
      className={`border-primary/10 flex gap-3.5 border-t py-3.5 transition-opacity first:border-t-0 first:pt-0 sm:gap-4 ${
        item.removing ? "opacity-50" : ""
      }`}
    >
      <Link
        href={`/products/${item.slug}`}
        aria-label={`View ${item.name}`}
        className="border-primary/10 relative size-16 shrink-0 overflow-hidden rounded-[14px] border bg-white sm:size-[72px]"
      >
        {item.image && (
          <Image
            src={item.image}
            alt={item.name}
            fill
            sizes="72px"
            className="object-cover"
          />
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <Link
            href={`/products/${item.slug}`}
            className="font-heading text-primary hover:text-secondary min-w-0 text-[16px] leading-[1.2] font-bold tracking-[-0.02em] transition-colors sm:text-[18px]"
          >
            {item.name}
          </Link>

          {/* WooCommerce's own line total: BOGO and sale prices are already in it. */}
          <p className="text-primary m-0 flex shrink-0 flex-col items-end text-[15px] font-bold tabular-nums">
            {!item.pending && item.wasTotal != null && (
              <s className="text-muted text-[12px] font-medium">
                {formatCartMoney(item.wasTotal)}
              </s>
            )}
            {item.pending ? (
              <span className="text-muted text-[13px] font-semibold">
                {(item.removing || String(item.key).startsWith("pending-")) && (
                  <LoaderCircle
                    size={13}
                    aria-hidden="true"
                    className="mr-1 inline animate-spin motion-reduce:animate-none"
                  />
                )}
                {item.removing ? "Removing…" : String(item.key).startsWith("pending-") ? "Adding…" : "Updating…"}
              </span>
            ) : item.free ? (
              <span className="rounded-full bg-[#FFF3D6] px-2.5 py-0.5 text-[12px] font-bold tracking-wide text-[#8A6418]">
                FREE
              </span>
            ) : (
              formatCartMoney(item.lineTotal)
            )}
          </p>
        </div>

        <div className="-mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1">
          {item.variantLabel && (
            <span className={`${stamp} tabular-nums`}>{item.variantLabel}</span>
          )}

          {unitPrice != null && (
            <span className="text-muted text-[12.5px] font-semibold tabular-nums">
              {item.variantLabel ? "· " : ""}
              {quantity} × {formatCartMoney(unitPrice)}
            </span>
          )}

          {item.dailyDrop && <DailyDropBadge />}

          {!item.gift && !item.autoFree && <LimitedSupplyBadge slug={item.slug} />}

          {item.kitId && (
            <span className="inline-flex w-fit items-center rounded-full border border-[#D8B46A]/60 bg-[#FFF8EC] px-2 py-0.5 font-sans text-[11px] font-bold tabular-nums text-[#8A6418]">
              Kit pricing
            </span>
          )}
        </div>

        {item.giftTier ? (
          <GiftLineControls item={item} />
        ) : item.gift || item.autoFree ? (
          <div>
            <span className="text-ng-data inline-flex h-9 items-center rounded-full bg-[#FFF3D6] px-3.5 font-semibold text-[#8A6418]">
              {item.gift ? "1 gift" : `${item.quantity} free with BOGO`}
            </span>
          </div>
        ) : (
        <div className="flex items-center gap-2.5">
          <div className="border-primary/15 inline-flex shrink-0 items-center gap-0.5 rounded-full border bg-white p-0.5">
            <button
              type="button"
              aria-label={`Decrease quantity of ${item.name}`}
              disabled={quantity <= 1}
              onClick={() => updateQuantity(item.key, quantity - 1)}
              className="text-primary inline-flex size-7 items-center justify-center rounded-full transition-colors hover:bg-[var(--mist)] disabled:opacity-40"
            >
              <Minus aria-hidden="true" className="size-3.5" strokeWidth={2} />
            </button>

            <span className="text-primary min-w-6 text-center text-[14px] font-semibold tabular-nums">
              {quantity}
            </span>

            <button
              type="button"
              aria-label={`Increase quantity of ${item.name}`}
              disabled={atLimit}
              onClick={() => updateQuantity(item.key, quantity + 1)}
              className="text-primary inline-flex size-7 items-center justify-center rounded-full transition-colors hover:bg-[var(--mist)] disabled:opacity-40"
            >
              <Plus aria-hidden="true" className="size-3.5" strokeWidth={2} />
            </button>
          </div>

          {atLimit && item.maxStock != null && (
            <span className="text-muted text-[12px] font-medium">
              {item.maxStock} in stock
            </span>
          )}

          <span aria-hidden="true" className="flex-1" />

          <button
            type="button"
            aria-label={`Remove ${item.name}`}
            onClick={() => removeItem(item.key)}
            className="text-muted inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12.5px] font-semibold transition-colors hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 aria-hidden="true" className="size-3.5" />
            Remove
          </button>
        </div>
        )}
      </div>
    </li>
  );
}

/* -- the settling state ----------------------------------------------------- */

function Settling() {
  return (
    <div className={plate}>
      <p className="sr-only" role="status">
        Loading your cart
      </p>

      <div aria-hidden="true" className="space-y-3">
        {[0, 1].map((row) => (
          <div className="flex gap-4" key={row}>
            <div className="size-20 shrink-0 rounded-[14px] bg-[var(--mist)] sm:size-24" />

            <div className="flex-1 space-y-2 py-2">
              <div className="h-4 w-2/5 rounded bg-[var(--mist)]" />
              <div className="h-3 w-1/5 rounded bg-[var(--mist)]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -- the also-available rail ------------------------------------------------ */

function AlsoAvailable() {
  const { items, addItem } = useCart();
  const products = useProducts();

  const inCart = new Set(items.map((item) => item.slug));

  const rows = products
    .filter((product) => product.active !== false && !inCart.has(product.slug))
    .slice(0, 4);

  if (!rows.length) return null;

  return (
    <section aria-label="Also available" className="mt-10">
      <header className="mb-5">
        <p className={`m-0 mb-2 ${stamp}`}>Also available</p>
        <DatumRule />
      </header>

      <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4">
        {rows.map((product) => {
          const variant =
            product.variants?.[product.defaultVariant] || product.variants?.[0];

          if (!variant) return null;

          const available =
            variant.inStock !== false &&
            (variant.stock == null || Number(variant.stock) > 0);

          return (
            <li key={product.id}>
              <article className="border-primary/10 relative flex h-full flex-col gap-3 rounded-[18px] border bg-white p-4">
                <Link
                  href={`/products/${product.slug}`}
                  className="flex items-center gap-3"
                >
                  <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-white">
                    {product.image && (
                      <Image
                        src={product.image}
                        alt=""
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    )}
                  </span>

                  <span className="min-w-0">
                    <span className="font-heading text-primary block truncate text-[15px] font-bold">
                      {product.name}
                    </span>

                    <span className={`block ${stamp} tabular-nums`}>
                      {variant.label || variant.strength || variant.size}
                    </span>
                  </span>
                </Link>

                <div className="mt-auto flex items-center justify-between gap-2">
                  <span className="text-primary text-[15px] font-bold tabular-nums">
                    {formatCartMoney(variant.price)}
                  </span>

                  <button
                    type="button"
                    disabled={!available}
                    onClick={() => addItem(product, variant, 1).catch(() => {})}
                    className="border-primary/15 text-primary inline-flex h-9 items-center justify-center rounded-full border bg-white px-4 font-sans text-[12px] font-semibold transition-colors hover:border-[var(--gold)] hover:bg-[#FFF8EC] disabled:opacity-40"
                  >
                    {available ? "Add" : "Coming soon"}
                  </button>
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* -- the page --------------------------------------------------------------- */

export default function CartPageClient() {
  useViewCart(true);
  const {
    items,
    kits,
    looseItems,
    itemCount,
    subtotal,
    discount,
    shipping,
    tax,
    total,
    fees,
    coupons,
    hydrated,
    busy,
    error,
  } = useCart();

  // What WooCommerce's pricing rules (the BOGO) took off the lines.
  const offerSaving = items.reduce(
    (sum, item) => sum + Math.max(0, (item.wasTotal ?? item.lineTotal) - item.lineTotal),
    0,
  );

  const lines = items.length;

  return (
    <main className="min-h-screen bg-[var(--mist-light)] pt-28 pb-16 sm:pt-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {!hydrated ? (
          <Settling />
        ) : !lines ? (
          <>
            <div className={`${plate} text-center`}>
              <PlateTitle>Nothing is on the manifest yet.</PlateTitle>

              <p className="text-muted m-0 mx-auto mt-3 max-w-[48ch] text-[16px] leading-[1.65]">
                Add a compound from the catalogue and it will be listed here
                with its strength, unit price and line total.
              </p>

              <div className="mt-6">
                <Link
                  href="/shop"
                  className="bg-primary hover:bg-primary-light group inline-flex h-[52px] items-center justify-center gap-2 rounded-full px-7 font-sans text-[13px] font-semibold text-white transition-colors"
                >
                  Open the catalogue
                  <ArrowRight
                    aria-hidden="true"
                    className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                    strokeWidth={1.5}
                  />
                </Link>
              </div>
            </div>

            <AlsoAvailable />
          </>
        ) : (
          <>
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
              <div className={plate}>
                <header className="mb-5 flex items-baseline justify-between gap-4">
                  <PlateTitle>Your Cart</PlateTitle>

                  <p className={`m-0 ${stamp} tabular-nums`}>
                    {lines} {lines === 1 ? "line" : "lines"} · {itemCount}{" "}
                    {itemCount === 1 ? "unit" : "units"}
                  </p>
                </header>

                <DatumRule className="mb-5" />

                {kits.length > 0 && (
                  <div className="space-y-4">
                    {kits.map((kit) => (
                      <CartKit key={kit.id} kit={kit} />
                    ))}
                  </div>
                )}

                {kits.length > 0 && looseItems.length > 0 && (
                  <h3 className="font-heading text-primary mt-7 mb-4 text-[18px] font-semibold tracking-[-0.02em]">
                    Other items
                  </h3>
                )}

                <ul className="m-0 list-none p-0">
                  {looseItems.map((item) => (
                    <ManifestLine item={item} key={item.key} />
                  ))}
                </ul>
              </div>

              <div className={`${plate} lg:sticky lg:top-28`}>
                <PlateTitle>Summary</PlateTitle>

                <DatumRule className="mt-4 mb-5" />

                <div className="mb-5">
                  <ShippingGauge />
                  <GiftLadder className="mt-3" />
                </div>

                <div className="mb-5">
                  <CouponField />
                </div>

                <dl className="m-0 space-y-2">
                  {offerSaving > 0 && (
                    <div className="flex items-center justify-between gap-4 rounded-[14px] bg-[#FFF8EC] px-2.5 py-2">
                      <dt className="text-[13px] font-semibold text-[var(--gold-deep)]">
                        Offer saving
                        <span className="block font-sans text-[11px] font-medium text-[var(--gold-deep)]/70">
                          Already in the lines above
                        </span>
                      </dt>
                      <dd className="m-0 text-[15px] font-bold tabular-nums text-[var(--gold-deep)]">
                        {formatCartMoney(offerSaving)}
                      </dd>
                    </div>
                  )}

                  {discount > 0 && (
                    <div className="flex items-center justify-between gap-4 rounded-[14px] bg-[#FFF8EC] px-2.5 py-2">
                      <dt className="text-[13px] font-semibold text-[var(--gold-deep)]">
                        Discount
                        {coupons[0] ? ` · ${coupons[0].code.toUpperCase()}` : ""}
                      </dt>
                      <dd className="m-0 text-[15px] font-bold tabular-nums text-[var(--gold-deep)]">
                        −{formatCartMoney(discount)}
                      </dd>
                    </div>
                  )}

                  <div className="flex items-baseline justify-between gap-4">
                    <dt className={stamp}>Subtotal</dt>
                    <dd className="text-primary m-0 text-[15px] font-bold tabular-nums">
                      {formatCartMoney(subtotal)}
                    </dd>
                  </div>

                  <div className="flex items-baseline justify-between gap-4">
                    <dt className={stamp}>Shipping</dt>
                    <dd className="text-muted m-0 text-[14px] tabular-nums">
                      {shipping == null
                        ? "Calculated at checkout"
                        : shipping === 0
                          ? "Free"
                          : `${formatCartMoney(shipping)} est.`}
                    </dd>
                  </div>

                  {fees.map((fee) => (
                    <div key={fee.key} className="flex items-baseline justify-between gap-4">
                      <dt className={stamp}>{fee.name}</dt>
                      <dd className="text-primary m-0 text-[15px] tabular-nums">
                        {formatCartMoney(fee.amount)}
                      </dd>
                    </div>
                  ))}

                  {tax > 0 && (
                    <div className="flex items-baseline justify-between gap-4">
                      <dt className={stamp}>Tax</dt>
                      <dd className="text-primary m-0 text-[15px] tabular-nums">
                        {formatCartMoney(tax)}
                      </dd>
                    </div>
                  )}

                  <div className="border-primary/10 flex items-baseline justify-between gap-4 border-t pt-3">
                    <dt className="font-heading text-primary text-[22px] font-semibold tracking-[-0.03em]">
                      Total
                    </dt>
                    <dd className="font-heading text-primary m-0 text-[22px] font-semibold tabular-nums tracking-[-0.03em]">
                      {busy ? "Updating…" : formatCartMoney(total || subtotal)}
                    </dd>
                  </div>
                </dl>

                <ShipTodayTimer className="mt-5" />

                <div className="mt-3 grid gap-2">
                  <CheckoutButton className="bg-primary hover:bg-primary-light group inline-flex h-[52px] items-center justify-center gap-2 rounded-full px-7 font-sans text-[13px] font-semibold text-white transition-colors">
                    Checkout
                    <ArrowRight
                      aria-hidden="true"
                      className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                      strokeWidth={1.5}
                    />
                  </CheckoutButton>

                  <Link
                    href="/shop"
                    className="border-primary/15 text-primary hover:bg-primary/5 inline-flex h-[52px] items-center justify-center rounded-full border bg-white px-7 font-sans text-[13px] font-semibold transition-colors"
                  >
                    Keep shopping
                  </Link>
                </div>

                <p className="text-muted m-0 mt-4 text-[13px]">
                  Final shipping and taxes are confirmed at checkout.
                </p>
              </div>
            </div>

            <AlsoAvailable />
          </>
        )}
      </div>
    </main>
  );
}
