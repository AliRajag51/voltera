"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronUp, ArrowUpRight, X, Check, ShoppingBag } from "lucide-react";

import { formatKitPrice } from "@/data/kit";
import { useCart } from "@/context/CartContext";
import KitSummary from "./KitSummary";

export default function MobileKitSummary(props) {
  const { selectedKit, totalQuantity, total, onAddToCart, editing, saving } = props;

  const [isOpen, setIsOpen] = useState(false);

  const dialogRef = useRef(null);
  const { isOpen: isCartOpen } = useCart();

  const remaining = Math.max(0, selectedKit.size - totalQuantity);

  const isComplete = totalQuantity === selectedKit.size;

  const progress = Math.min(100, (totalQuantity / selectedKit.size) * 100);

useEffect(() => {
  if (!isOpen || isCartOpen) return;

  const previousFocus = document.activeElement;
  const dialog = dialogRef.current;

  dialog?.focus({ preventScroll: true });

  const handleKeyDown = (event) => {
    if (event.key === "Escape") {
      setIsOpen(false);
    }

    if (event.key !== "Tab" || !dialog) return;

    const elements = Array.from(
      dialog.querySelectorAll(
        'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex="0"]',
      ),
    ).filter((element) => element.getClientRects().length > 0);

    if (!elements.length) return;

    const first = elements[0];
    const last = elements[elements.length - 1];

    if (
      event.shiftKey &&
      (document.activeElement === first || document.activeElement === dialog)
    ) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  document.addEventListener("keydown", handleKeyDown);

  return () => {
    document.removeEventListener("keydown", handleKeyDown);

    if (!isCartOpen && previousFocus?.isConnected) {
      previousFocus.focus?.({ preventScroll: true });
    }
  };
}, [isOpen, isCartOpen]);

  // Close the sheet when the cart drawer opens.

  useEffect(() => {
    if (isCartOpen) {
      setIsOpen(false);
    }
  }, [isCartOpen]);

  // Close the mobile sheet on desktop resize.

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");

    const handleResize = () => {
      if (media.matches) {
        setIsOpen(false);
      }
    };

    media.addEventListener("change", handleResize);

    return () => {
      media.removeEventListener("change", handleResize);
    };
  }, []);

  // Lock background scrolling while the sheet is open.

  useEffect(() => {
    if (!isOpen || isCartOpen) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, isCartOpen]);

  const handleAddKit = () => {
    if (!isComplete) {
      setIsOpen(true);
      return;
    }

    onAddToCart();
  };

return (
  <div className="lg:hidden">
    {/* ==========================================
        FLOATING KIT BAR
    ========================================== */}

    {!isCartOpen && (
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[90] px-3 pb-[calc(12px+env(safe-area-inset-bottom))] sm:px-5">
        <div className="border-primary/15 pointer-events-auto relative mx-auto max-w-lg overflow-hidden rounded-[22px] border bg-white p-2.5 shadow-[0_8px_40px_rgba(21,46,77,0.2)]">
          {/* GOLD PROGRESS LINE */}

          <div
            role="progressbar"
            aria-label="Kit completion"
            aria-valuemin={0}
            aria-valuemax={selectedKit.size}
            aria-valuenow={totalQuantity}
            className="absolute inset-x-0 top-0 h-[3px] bg-[#F1E8D8]"
          >
            <div
              className="h-full rounded-full bg-linear-to-r from-[var(--gold-light)] to-[var(--gold-deep)] transition-[width] duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            {/* OPEN KIT SUMMARY */}

            <button
              type="button"
              aria-label="View your kit summary"
              aria-haspopup="dialog"
              aria-expanded={isOpen}
              onClick={() => setIsOpen(true)}
              className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-[var(--gold-deep)]/20 bg-[#FFF9EF] text-[var(--gold-deep)]">
                {isComplete ? (
                  <Check size={20} strokeWidth={2} />
                ) : (
                  <ChevronUp size={20} strokeWidth={1.8} />
                )}
              </span>

              <div className="min-w-0">
                <p
                  aria-live="polite"
                  className="text-ng-data text-muted font-medium"
                >
                  {totalQuantity} of {selectedKit.size} items
                </p>

                <p className="font-heading text-primary mt-0.5 text-lg leading-none font-semibold tabular-nums">
                  {formatKitPrice(total)}
                </p>
              </div>
            </button>

            {/* FLOATING CTA */}

            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="btn-hero-primary text-ng-data inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 px-4 font-semibold"
            >
              {isComplete ? (
                <>
                  Review Kit
                  <ArrowUpRight size={15} />
                </>
              ) : totalQuantity === 0 ? (
                "Your Kit"
              ) : (
                `Add ${remaining} more`
              )}
            </button>
          </div>
        </div>
      </div>
    )}

    {/* ==========================================
        MOBILE BOTTOM DRAWER
    ========================================== */}

    <div
      aria-hidden={!isOpen}
      inert={!isOpen}
      className={`fixed inset-0 z-[150] overflow-hidden transition-[visibility] duration-300 motion-reduce:transition-none ${
        isOpen ? "visible" : "pointer-events-none invisible"
      }`}
    >
      {/* BACKDROP */}

      <button
        type="button"
        tabIndex={-1}
        aria-label="Close kit summary"
        onClick={() => setIsOpen(false)}
        className={`bg-primary-dark/50 absolute inset-0 backdrop-blur-[2px] transition-opacity duration-300 motion-reduce:transition-none ${
          isOpen ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* SLIDING DRAWER */}

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal={isOpen ? true : undefined}
        aria-labelledby="mobile-kit-title"
        tabIndex={-1}
        className={`absolute inset-x-0 bottom-0 mx-auto flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl transition-transform duration-300 ease-out outline-none motion-reduce:transition-none ${
          isOpen ? "translate-y-0" : "translate-y-full"
        }`}
      >
        {/* ==========================================
            SHEET HEADER
        ========================================== */}

        <header className="border-primary/10 shrink-0 border-b px-4 pt-3 pb-4 sm:px-5">
          <div
            aria-hidden="true"
            className="bg-primary/15 mx-auto mb-4 h-1 w-10 rounded-full"
          />

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex size-10 items-center justify-center rounded-xl border border-[var(--gold-deep)]/20 bg-[#FFF9EF] text-[var(--gold-deep)]">
                <ShoppingBag size={19} strokeWidth={1.7} />
              </span>

              <div>
                <h2
                  id="mobile-kit-title"
                  className="font-heading text-primary text-lg font-semibold"
                >
                  Your Research Kit
                </h2>

                <p className="text-ng-data text-muted">
                  {totalQuantity} of {selectedKit.size} items
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close kit summary"
              className="border-primary/10 bg-primary-soft text-primary hover:bg-primary flex size-9 shrink-0 items-center justify-center rounded-full border transition-colors hover:text-white"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        {/* ==========================================
            SCROLLABLE SUMMARY
        ========================================== */}

        <div className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain px-2 py-2 sm:px-3">
          <KitSummary {...props} compact hideCheckout />
        </div>

        {/* ==========================================
            STICKY SHEET FOOTER
        ========================================== */}

        <footer className="border-primary/10 shrink-0 border-t bg-white px-4 pt-4 pb-[calc(16px+env(safe-area-inset-bottom))] sm:px-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <span className="text-ng-body text-primary font-semibold">
              Your Kit Total
            </span>

            <span className="font-heading text-primary text-2xl font-semibold tabular-nums">
              {formatKitPrice(total)}
            </span>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={isComplete ? handleAddKit : () => setIsOpen(false)}
            className="btn-hero-primary text-ng-data flex min-h-12 w-full items-center justify-center gap-2 px-5 font-semibold"
          >
            {isComplete ? (
              <>
                {saving ? "Saving…" : editing ? "Save Kit" : "Add Kit to Cart"}
                <ArrowUpRight size={17} />
              </>
            ) : totalQuantity === 0 ? (
              "Start Selecting Products"
            ) : (
              `Continue Shopping · Add ${remaining} More`
            )}
          </button>
        </footer>
      </div>
    </div>
  </div>
);
}
