"use client";

import Image from "next/image";
import {
  Gift,
  Package,
  RotateCcw,
  Plus,
  Minus,
  ArrowUpRight,
  Check,
} from "lucide-react";

import {
  KIT_OPTIONS,
  MAX_PER_PRODUCT,
  formatKitPrice,
} from "@/data/kit";

export default function KitSummary({
  selectedKit,
  onKitChange,
  selectedItems,
  totalQuantity,
  subtotal,
  savings,
  total,
  onAdd,
  onRemove,
  onReset,
  onAddToCart,
  cartMessage,
  bogoOffer = null,
  kitOptions = KIT_OPTIONS,
  kitOffers = false,
  editing = false,
  saving = false,
  compact = false,
  hideCheckout = false,
}) {
  const remaining = Math.max(0, selectedKit.size - totalQuantity);

  const progress = Math.min(100, (totalQuantity / selectedKit.size) * 100);

  const isComplete = totalQuantity === selectedKit.size;

  return (
    <aside
      className={`min-w-0 bg-white ${
        compact
          ? "rounded-none"
          : "overflow-hidden rounded-[24px] border border-[var(--hairline)] shadow-[0_8px_30px_rgba(21,46,77,0.06)]"
      }`}
    >
      <div className={compact ? "p-3 sm:p-4" : "p-4 sm:p-5"}>
        {/* ==========================================
            DESKTOP HEADER
        ========================================== */}

        {!compact && (
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="text-ng-label text-muted font-sans font-semibold tracking-wider uppercase">
                Build a Kit
              </span>

              <h2 className="font-heading text-primary mt-1 text-xl font-semibold tracking-tight sm:text-2xl">
                Your Kit.
              </h2>
            </div>

            <button
              type="button"
              onClick={onReset}
              disabled={totalQuantity === 0}
              className="border-primary/10 text-ng-data text-primary hover:bg-primary/5 inline-flex items-center gap-1.5 rounded-full border px-3 py-2 font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RotateCcw size={13} />
              Reset
            </button>
          </div>
        )}

        {/* ==========================================
            MOBILE RESET & PRODUCT LIMIT
        ========================================== */}

        <div
          className={`flex items-center justify-between gap-3 ${
            compact ? "mb-3" : "mt-3"
          }`}
        >
          <p className="text-ng-data text-muted leading-5">
            Maximum {MAX_PER_PRODUCT} items of the same product per kit.
          </p>

          {compact && totalQuantity > 0 && (
            <button
              type="button"
              onClick={onReset}
              className="text-ng-data text-primary inline-flex shrink-0 items-center gap-1.5 font-semibold transition-colors hover:text-[var(--gold-deep)]"
            >
              <RotateCcw size={13} />
              Reset
            </button>
          )}
        </div>

        {/* ==========================================
            KIT SIZE OPTIONS
        ========================================== */}

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {kitOptions.map((kit) => {
            const selected = selectedKit.id === kit.id;

            return (
              <button
                key={kit.id}
                type="button"
                disabled={totalQuantity > kit.size}
                aria-pressed={selected}
                onClick={() => onKitChange(kit)}
                className={`relative rounded-[16px] border p-3 text-left transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-40 ${
                  selected
                    ? "border-[var(--gold-deep)] bg-[#FFFCF5] ring-1 ring-[var(--gold-deep)]/20"
                    : "border-[var(--hairline)] bg-white hover:border-[var(--gold-deep)]/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ng-label text-muted font-semibold tracking-wide uppercase">
                    {kit.name}
                  </span>

                  <span
                    className={`flex size-4 shrink-0 items-center justify-center rounded-full border ${
                      selected
                        ? "border-[var(--gold-deep)] bg-[var(--gold-deep)] text-white"
                        : "border-primary/20 bg-white"
                    }`}
                  >
                    {selected && <Check size={10} strokeWidth={3} />}
                  </span>
                </div>

                <span className="font-heading text-primary mt-2 block text-lg leading-none font-semibold">
                  {kit.size} Items
                </span>

                {kit.discount > 0 && (
                  <span className="text-ng-data mt-2 block font-semibold text-[var(--gold-deep)]">
                    Save {kit.discount}%
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ==========================================
            KIT PROGRESS
        ========================================== */}

        <div className="mt-4 rounded-2xl border border-[var(--hairline)] bg-[#FAF9F6] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-ng-data text-primary font-semibold">
              {totalQuantity} of {selectedKit.size} items
            </span>

            <span className="text-ng-data font-semibold text-[var(--gold-deep)] tabular-nums">
              {Math.round(progress)}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-label="Kit completion"
            aria-valuemin={0}
            aria-valuemax={selectedKit.size}
            aria-valuenow={totalQuantity}
            className="mt-3 h-2 overflow-hidden rounded-full border border-[var(--gold-deep)]/15 bg-white"
          >
            <div
              className="h-full rounded-full bg-linear-to-r from-[var(--gold-light)] to-[var(--gold-deep)] transition-[width] duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>

          <p aria-live="polite" className="text-ng-data text-muted mt-2">
            {isComplete
              ? "Your kit is complete."
              : `${remaining} more ${
                  remaining === 1 ? "item" : "items"
                } needed`}
          </p>
        </div>

        {/* ==========================================
            WHAT COMES FREE
        ========================================== */}

        <ul className="mt-3 space-y-1.5">
          {[
            // "match" adds a free one for each item; "mix" makes the cheapest
            // of every two items free.
            bogoOffer &&
              (bogoOffer === "match"
                ? `+${selectedKit.size} free with BOGO`
                : `${Math.floor(selectedKit.size / 2)} of ${selectedKit.size} items free with BOGO`),
            kitOffers && "Free 10ml reconstitution water included",
          ]
            .filter(Boolean)
            .map((perk) => (
              <li
                key={perk}
                className="text-ng-data flex items-center gap-2 rounded-xl bg-[#FFF8EC] px-3 py-2 font-semibold text-[#8A6418]"
              >
                <Gift size={15} aria-hidden="true" className="shrink-0" />
                {perk}
              </li>
            ))}
        </ul>

        {/* ==========================================
            SELECTED PRODUCTS
        ========================================== */}

        <div className="mt-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-heading text-ng-body text-primary font-semibold">
              Selected Products
            </h3>

            <span className="bg-primary/5 text-ng-data text-primary rounded-full px-2.5 py-1 font-medium">
              {totalQuantity} {totalQuantity === 1 ? "item" : "items"}
            </span>
          </div>

          {selectedItems.length > 0 ? (
            <div className="space-y-2">
              {selectedItems.map((item) => {
                const productQuantity = selectedItems
                  .filter((entry) => entry.product.slug === item.product.slug)
                  .reduce((sum, entry) => sum + entry.quantity, 0);

                const canIncrease =
                  remaining > 0 &&
                  productQuantity < MAX_PER_PRODUCT &&
                  item.variant.inStock !== false &&
                  (item.variant.stock == null ||
                    item.quantity < Number(item.variant.stock));

                return (
                  <div
                    key={item.key}
                    className="flex min-w-0 items-center gap-2.5 rounded-[14px] border border-[var(--hairline)] bg-white p-2"
                  >
                    {/* PRODUCT IMAGE */}

                    <div className="relative size-12 shrink-0 overflow-hidden rounded-[10px] bg-[var(--ivory)]">
                      {item.product.image && (
                        <Image
                          src={item.product.image}
                          alt={item.product.name}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      )}
                    </div>

                    {/* PRODUCT DETAILS */}

                    <div className="min-w-0 flex-1">
                      <p
                        title={item.product.name}
                        className="text-ng-data text-primary truncate font-semibold"
                      >
                        {item.product.name}
                      </p>

                      <p className="text-ng-label text-muted mt-0.5 leading-4">
                        {item.variant.label}
                      </p>

                      <p className="text-ng-data text-primary mt-1 font-semibold">
                        {formatKitPrice(
                          Number(item.variant.price) * item.quantity,
                        )}
                      </p>
                    </div>

                    {/* QUANTITY CONTROLS */}

                    <div className="border-primary/10 flex shrink-0 items-center gap-1 rounded-full border bg-[#F5F7FA] p-0.5">
                      <button
                        type="button"
                        aria-label={`Remove one ${item.product.name} ${item.variant.label}`}
                        onClick={() => onRemove(item.key)}
                        className="text-primary hover:bg-primary/10 flex size-7 items-center justify-center rounded-full bg-white transition-colors"
                      >
                        <Minus size={13} strokeWidth={2} />
                      </button>

                      <span className="text-primary min-w-4 text-center text-xs font-semibold tabular-nums">
                        {item.quantity}
                      </span>

                      <button
                        type="button"
                        disabled={!canIncrease}
                        aria-label={`Add one ${item.product.name} ${item.variant.label}`}
                        onClick={() => onAdd(item.product, item.variant)}
                        className="bg-primary flex size-7 items-center justify-center rounded-full text-white transition-colors hover:bg-[var(--navy)] disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <Plus size={13} strokeWidth={2} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="border-primary/15 flex min-h-[110px] flex-col items-center justify-center rounded-2xl border border-dashed bg-[#FAFBFC] px-4 py-5 text-center">
              <Package
                size={26}
                strokeWidth={1.4}
                className="text-primary/35"
              />

              <p className="text-ng-data text-muted mt-2 max-w-[210px] leading-5">
                Your selected products will appear here.
              </p>
            </div>
          )}
        </div>

        {/* ==========================================
            ORDER TOTALS
        ========================================== */}

        <dl className="border-primary/10 text-ng-data mt-5 space-y-2.5 border-t pt-4">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted">Product subtotal</dt>

            <dd className="text-primary font-semibold tabular-nums">
              {formatKitPrice(subtotal)}
            </dd>
          </div>

          {selectedKit.discount > 0 && (
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">
                Kit Savings ({selectedKit.discount}%)
              </dt>

              <dd className="font-semibold text-[var(--gold-deep)] tabular-nums">
                −{formatKitPrice(savings)}
              </dd>
            </div>
          )}

          {/* MOBILE TOTAL IS ALREADY IN THE SHEET FOOTER */}

          {!compact && (
            <div className="border-primary/10 flex items-center justify-between gap-3 border-t pt-3">
              <dt className="font-heading text-ng-body text-primary font-semibold">
                Your Kit Total
              </dt>

              <dd className="font-heading text-primary text-[24px] leading-none font-semibold tracking-tight tabular-nums">
                {formatKitPrice(total)}
              </dd>
            </div>
          )}
        </dl>

        {/* ==========================================
            DESKTOP ADD KIT TO CART
        ========================================== */}

        {!hideCheckout && (
          <button
            type="button"
            disabled={!isComplete || saving}
            onClick={onAddToCart}
            className="btn-hero-primary text-ng-data mt-4 flex min-h-11 w-full items-center justify-center gap-2 px-4 font-semibold disabled:pointer-events-none disabled:opacity-45"
          >
            {isComplete ? (
              <>
                {saving ? "Saving…" : editing ? "Save Kit" : "Add Kit to Cart"}
                <ArrowUpRight size={16} />
              </>
            ) : (
              `Select ${remaining} More to Continue`
            )}
          </button>
        )}

        {/* CART MESSAGE */}

        {cartMessage && (
          <p
            role="status"
            className="text-ng-data text-primary mt-3 text-center leading-5"
          >
            {cartMessage}
          </p>
        )}

        {/* DISCLAIMER */}

        <p className="text-ng-label text-muted mt-3 text-center leading-5">
          {kitOffers
            ? "Kit savings apply once your kit is complete. Shipping and taxes are excluded."
            : "BOGO savings are applied in your cart. Shipping and taxes are excluded."}
        </p>
      </div>
    </aside>
  );
}
