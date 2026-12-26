"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { Check, ChevronRight, Gift, LoaderCircle, Lock, X } from "lucide-react";
import { formatCartMoney, useCart } from "@/context/CartContext";
import { useProducts } from "@/context/CatalogContext";
import { giftName } from "@/data/gift-tiers";
import { BOGO_ENDS_TEXT } from "@/lib/bogo-end";

/*
 * The free gift ladder, until the BOGO ends (Dec 31): choose one free gift at each
 * spend level reached. WordPress says who sees it and when, what counts and
 * which gifts there are (cart.giftLadder); without that nothing here is drawn.
 *
 *   <GiftLadder />        the strip in the cart, which opens the ladder
 *   <GiftLineControls />  the level and "Remove" on a gift's own cart line
 *   <LadderDialog />      also opened by the checkout button while a gift that
 *                         was earned has not been chosen (client, 2026-12-25)
 */

const GOLD_BAR = "bg-[linear-gradient(90deg,#C9953D_0%,#D9AA57_55%,#E8C77B_100%)]";
const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
/** "$38", or "$38.50" when there are cents. */
const short = (value) => formatCartMoney(value).replace(/\.00$/, "");

// The offer's own dates are in WordPress (gift-ladder.php); this only says them.
// Client, 2026-12-26: the gifts stay after Christmas, until the BOGO ends.
const OFFER_DAY = "Free gifts";
const OFFER_ENDS = BOGO_ENDS_TEXT;

export function useLadder() {
  const { giftLadder } = useCart();
  return useMemo(() => {
    if (!giftLadder?.tiers.length) return null;
    const { spend } = giftLadder;
    let from = 0;
    const tiers = giftLadder.tiers.map((tier) => {
      const row = {
        ...tier,
        unlocked: spend >= tier.min,
        toGo: Math.max(0, Math.round((tier.min - spend) * 100) / 100),
        // How far the spend is between the level before and this one.
        step: Math.max(0, Math.min(100, ((spend - from) / (tier.min - from)) * 100)),
      };
      from = tier.min;
      return row;
    });
    return {
      spend,
      tiers,
      unlocked: tiers.filter((tier) => tier.unlocked).length,
      toChoose: tiers.filter((tier) => tier.unlocked && !tier.chosen && tier.gifts.length).length,
      next: tiers.find((tier) => !tier.unlocked) || null,
    };
  }, [giftLadder]);
}

/* ------------------------------------------------------------- the strip */

export default function GiftLadder({ className = "" }) {
  const ladder = useLadder();
  const { items } = useCart();
  const [open, setOpen] = useState(false);

  if (!ladder || !items.length) return null;
  const { toChoose, next, tiers, unlocked } = ladder;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className={`group block w-full rounded-[18px] border border-[#D8B46A]/60 bg-[linear-gradient(120deg,#FFF8EC_0%,#FFF3D6_100%)] px-4 py-3 text-left transition-shadow hover:shadow-[0_8px_22px_rgba(152,98,29,0.14)] ${className}`}
      >
        <span className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[linear-gradient(150deg,#1c6045_0%,#0b3325_100%)] text-[#E8C77B]">
            <Gift size={20} strokeWidth={1.9} aria-hidden="true" />
          </span>
          {/* "Choose" sits beside the label, so the lines below have the full width. */}
          <span className="min-w-0 flex-1 font-sans">
            <span className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] leading-snug font-bold tracking-[0.04em] whitespace-nowrap text-[#A81E33] uppercase">
                Free gifts · Ends Dec 31
              </span>
              <span className="inline-flex shrink-0 items-center text-[13px] leading-none font-bold text-[var(--gold-deep)]">
                {toChoose > 0 ? "Choose" : "View"}
                <ChevronRight
                  size={16}
                  aria-hidden="true"
                  className="-mr-1 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                />
              </span>
            </span>
            <span className="mt-0.5 block text-[14px] leading-snug font-bold tracking-[-0.01em] text-[var(--navy)]">
              {toChoose > 0
                ? `You have ${plural(toChoose, "free gift")} to choose`
                : next
                  ? `${short(next.toGo)} away from ${unlocked ? "your next" : "a"} free gift`
                  : "All your free gifts are in your cart"}
            </span>
            <span className="mt-0.5 block text-[12.5px] leading-snug text-[#7A5A1E]">
              {toChoose > 0 && next
                ? `Spend ${short(next.toGo)} more to unlock another`
                : `${unlocked} of ${tiers.length} levels unlocked`}
            </span>
          </span>
        </span>

        <span aria-hidden="true" className="mt-2.5 grid grid-cols-4 gap-1.5">
          {tiers.map((tier) => (
            <span key={tier.min}>
              <span className="block h-1.5 overflow-hidden rounded-full bg-[#98621d]/15">
                <span
                  className={`block h-full rounded-full transition-[width] duration-700 motion-reduce:transition-none ${GOLD_BAR}`}
                  style={{ width: `${tier.step}%` }}
                />
              </span>
              <span
                className={`mt-1 flex items-center justify-end gap-1 font-sans text-[11px] font-bold tabular-nums ${
                  tier.unlocked ? "text-[var(--gold-deep)]" : "text-[#98621d]/60"
                }`}
              >
                {tier.chosen && <Check size={11} strokeWidth={3} />}${tier.min}
              </span>
            </span>
          ))}
        </span>
      </button>

      {open && <LadderDialog ladder={ladder} onClose={() => setOpen(false)} />}
    </>
  );
}

/* ------------------------------------------------------------ the ladder */

/** With `onCheckout`, the gifts earned are chosen here before checkout opens. */
export function LadderDialog({ ladder, onClose, onCheckout = null }) {
  const { busy, chooseGift } = useCart();
  const products = useProducts();
  const dialogRef = useRef(null);
  const listRef = useRef(null);
  const [choosing, setChoosing] = useState(null); // "level:id" on its way
  const [message, setMessage] = useState("");

  const byId = useMemo(
    () =>
      new Map(
        products.flatMap((product) =>
          (product.variants || []).map((variant) => [Number(variant.wooId), { product, variant }]),
        ),
      ),
    [products],
  );

  // On the way to checkout only the levels reached matter. A level whose gifts
  // cannot be shown never holds up an order.
  const levels = onCheckout ? ladder.tiers.filter((tier) => tier.unlocked) : ladder.tiers;
  const waiting = levels.filter(
    (tier) => tier.unlocked && !tier.chosen && tier.gifts.some((id) => byId.has(id)),
  );
  const nextLevel = waiting[0]?.min;

  useEffect(() => {
    const dialog = dialogRef.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (!dialog.open) dialog.showModal();
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  // After each choice, bring the next level that needs one into view.
  const guided = Boolean(onCheckout);
  useEffect(() => {
    const list = listRef.current;
    const level = guided && nextLevel && list?.querySelector(`[data-level="${nextLevel}"]`);
    if (!level) return;
    const top = list.scrollTop + level.getBoundingClientRect().top - list.getBoundingClientRect().top - 12;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollTo({ top, behavior: still ? "auto" : "smooth" });
  }, [guided, nextLevel]);

  async function choose(tier, id) {
    if (busy || choosing) return;
    setMessage("");
    setChoosing(`${tier}:${id}`);
    try {
      await chooseGift(tier, id);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setChoosing(null);
    }
  }

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby="gift-ladder-title"
      onClose={onClose}
      // The cart drawer underneath also listens for Escape and Tab.
      onKeyDown={(event) => event.nativeEvent.stopPropagation()}
      onClick={(event) => {
        if (event.target === dialogRef.current) dialogRef.current.close();
      }}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-[600px] overflow-hidden bg-[var(--mist-light)] p-0 text-[var(--navy)] shadow-[-24px_0_80px_rgba(0,0,0,0.3)] backdrop:bg-[#0e2139]/60 backdrop:backdrop-blur-[3px]"
    >
      <div className="flex h-full flex-col">
        <header className="relative shrink-0 overflow-hidden bg-[linear-gradient(125deg,#06231a_0%,#0f4431_60%,#1c6045_100%)] px-4 py-5 text-white sm:px-6">
          <span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-px bg-linear-to-r from-transparent via-[#E8C77B]/70 to-transparent"
          />
          <div className="flex items-start gap-3.5">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-[#E8C77B]/40 bg-[#C9953D]/20 text-[#E8C77B]">
              <Gift size={24} strokeWidth={1.7} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-[11px] font-bold">
                <span className="rounded-full bg-[#B3223A] px-2.5 py-0.5 tracking-[0.08em] text-white uppercase">
                  {OFFER_DAY}
                </span>
                <span className="text-[#E8C77B]">{OFFER_ENDS}</span>
              </p>
              <h2
                id="gift-ladder-title"
                className="font-heading text-[21px] leading-tight font-semibold tracking-tight text-white sm:text-[25px]"
              >
                {onCheckout ? `Choose your free gift${ladder.unlocked === 1 ? "" : "s"}` : "Your free gifts"}
              </h2>
              <p className="mt-1 font-sans text-[13.5px] leading-snug text-white/75" aria-live="polite">
                {onCheckout ? (
                  waiting.length ? (
                    <>
                      You earned{" "}
                      <strong className="font-bold text-[#E8C77B]">
                        {plural(ladder.unlocked, "free gift")}
                      </strong>
                      . Choose 1 from {ladder.unlocked === 1 ? "this list" : "each list"}, then continue
                      to checkout.
                    </>
                  ) : (
                    "All set. Your free gifts are in your cart."
                  )
                ) : (
                  <>
                    <strong className="font-bold text-white">{formatCartMoney(ladder.spend)}</strong>{" "}
                    after discounts · {ladder.unlocked} of {ladder.tiers.length} unlocked
                    {ladder.toChoose > 0 && (
                      <strong className="font-bold text-[#E8C77B]"> · {ladder.toChoose} to choose</strong>
                    )}
                  </>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current.close()}
              aria-label="Close free gifts"
              className="grid size-10 shrink-0 place-items-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <X size={19} strokeWidth={1.9} />
            </button>
          </div>
        </header>

        <div
          ref={listRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6"
        >
          <ol className="m-0 list-none p-0">
            {levels.map((tier, index) => (
              <Level
                key={tier.min}
                tier={tier}
                number={index + 1}
                last={index === levels.length - 1}
                byId={byId}
                choosing={choosing}
                disabled={busy || Boolean(choosing)}
                onChoose={choose}
              />
            ))}
          </ol>
        </div>

        <footer className="shrink-0 border-t border-[var(--hairline)] bg-white px-4 pt-3.5 pb-[max(14px,env(safe-area-inset-bottom))] sm:px-6">
          {message && (
            <p role="alert" className="mb-2.5 text-center font-sans text-[13.5px] font-semibold text-red-600">
              {message}
            </p>
          )}
          {onCheckout ? (
            <>
              <button
                type="button"
                disabled={waiting.length > 0 || busy || Boolean(choosing)}
                onClick={onCheckout}
                className="btn-primary h-12 w-full font-sans text-[15px] font-bold disabled:cursor-not-allowed disabled:opacity-60"
              >
                {choosing
                  ? "Adding your gift…"
                  : waiting.length
                    ? `Choose ${plural(waiting.length, "free gift")} to continue`
                    : "Continue to checkout"}
              </button>
              {/* A gift that could not be added must not stop the order. */}
              {message && waiting.length > 0 && !choosing && (
                <button
                  type="button"
                  onClick={onCheckout}
                  className="mt-2.5 block w-full text-center font-sans text-[13.5px] font-semibold text-[var(--navy)] underline underline-offset-2"
                >
                  Continue without this gift
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={() => dialogRef.current.close()}
              className="btn-primary h-12 w-full font-sans text-[15px] font-bold"
            >
              Back to cart
            </button>
          )}
          <p className="mt-2.5 mb-0 text-center font-sans text-[11px] font-semibold tracking-[0.12em] text-[var(--gold-deep)] uppercase">
            ◆ For laboratory research use only
          </p>
        </footer>
      </div>
    </dialog>,
    document.body,
  );
}

function Level({ tier, number, last, byId, choosing, disabled, onChoose }) {
  const gifts = tier.gifts.map((id) => ({ id, ...byId.get(id) })).filter((gift) => gift.product);

  return (
    <li data-level={tier.min} className="relative pb-7 pl-12 last:pb-1">
      {!last && (
        <span
          aria-hidden="true"
          className={`absolute top-9 bottom-0 left-[17px] w-0.5 ${
            tier.unlocked ? "bg-[#D9AA57]" : "bg-[var(--hairline)]"
          }`}
        />
      )}
      <span
        aria-hidden="true"
        className={`absolute top-0 left-0 grid size-9 place-items-center rounded-full font-sans text-[14px] font-bold ${
          tier.chosen
            ? "bg-[var(--navy)] text-[#E8C77B]"
            : tier.unlocked
              ? "bg-(image:--gold-metal) text-[#2e1f06]"
              : "border border-[var(--hairline)] bg-white text-[var(--navy)]/60"
        }`}
      >
        {tier.chosen ? <Check size={17} strokeWidth={2.8} /> : number}
      </span>

      <div className="flex min-h-9 items-center justify-between gap-3">
        <h3 className="font-heading m-0 text-[18px] font-semibold tracking-tight text-[var(--navy)]">
          Spend ${tier.min}
        </h3>
        <span
          className={`shrink-0 rounded-full px-3 py-1 font-sans text-[12px] font-bold tabular-nums ${
            tier.chosen
              ? "bg-[var(--navy)] text-white"
              : tier.unlocked
                ? "bg-(image:--gold-metal) text-[#2e1f06]"
                : "border border-[var(--hairline)] bg-white text-[var(--navy)]/75"
          }`}
        >
          {tier.chosen ? "Gift added" : tier.unlocked ? "Choose 1" : `${short(tier.toGo)} to go`}
        </span>
      </div>

      {!tier.unlocked && (
        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[var(--navy-wash)]">
          <div
            className={`h-full rounded-full transition-[width] duration-700 motion-reduce:transition-none ${GOLD_BAR}`}
            style={{ width: `${tier.step}%` }}
          />
        </div>
      )}

      <ul className="m-0 mt-3 grid list-none grid-cols-1 gap-2 p-0 min-[430px]:grid-cols-2">
        {gifts.map(({ id, product, variant }) => {
          const chosen = tier.chosen === id;
          const working = choosing === `${tier.min}:${id}`;
          return (
            <li key={id}>
              <button
                type="button"
                aria-pressed={chosen}
                disabled={!tier.unlocked || disabled}
                onClick={() => !chosen && onChoose(tier.min, id)}
                className={`relative flex h-full w-full items-center gap-2.5 rounded-2xl border bg-white p-2 pr-3 text-left transition-[border-color,box-shadow] ${
                  chosen
                    ? "border-[#C9953D] shadow-[0_0_0_1px_#C9953D]"
                    : tier.unlocked
                      ? "border-[var(--hairline)] enabled:hover:border-[#C9953D] enabled:hover:shadow-[0_6px_18px_rgba(1,17,59,0.08)]"
                      : "border-[var(--hairline)]"
                }`}
              >
                <span
                  className={`relative size-14 shrink-0 overflow-hidden rounded-xl bg-[#edf5fd] ${
                    tier.unlocked ? "" : "opacity-55 grayscale"
                  }`}
                >
                  {variant.image && (
                    <Image src={variant.image} alt="" fill sizes="56px" className="object-cover" />
                  )}
                </span>
                <span className="min-w-0 flex-1 font-sans">
                  <span
                    className={`block text-[13.5px] leading-tight font-bold ${
                      tier.unlocked ? "text-[var(--navy)]" : "text-[var(--navy)]/65"
                    }`}
                  >
                    {giftName(product, variant)}
                  </span>
                  <span className="mt-1 block text-[12px] leading-none">
                    <s className="text-[#5b6773]">{formatCartMoney(variant.price)}</s>{" "}
                    <strong className={tier.unlocked ? "text-[var(--gold-deep)]" : "text-[#5b6773]"}>
                      FREE
                    </strong>
                  </span>
                </span>
                {working ? (
                  <LoaderCircle
                    size={17}
                    aria-label="Adding"
                    className="shrink-0 animate-spin text-[var(--gold-deep)] motion-reduce:animate-none"
                  />
                ) : chosen ? (
                  <Check size={17} strokeWidth={3} aria-hidden="true" className="shrink-0 text-[var(--gold-deep)]" />
                ) : (
                  !tier.unlocked && (
                    <Lock size={14} aria-hidden="true" className="shrink-0 text-[var(--navy)]/40" />
                  )
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {tier.chosen && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChoose(tier.min, 0)}
          className="mt-2.5 font-sans text-[13px] font-semibold text-[#5b6773] underline underline-offset-2 hover:text-red-600 disabled:opacity-50"
        >
          {choosing === `${tier.min}:0` ? "Removing…" : "Remove this gift"}
        </button>
      )}
    </li>
  );
}

/* ------------------------------------------------------- on the cart line */

export function GiftLineControls({ item }) {
  const { busy, chooseGift } = useCart();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-ng-data inline-flex h-9 items-center gap-1.5 rounded-full bg-[#FFF3D6] px-3.5 font-semibold text-[#8A6418]">
        <Gift size={14} aria-hidden="true" /> ${item.giftTier} free gift
      </span>
      <button
        type="button"
        disabled={busy}
        onClick={() => chooseGift(item.giftTier, 0).catch(() => {})}
        className="text-ng-data font-sans text-[#5b6773] underline-offset-2 hover:text-red-600 hover:underline disabled:opacity-50"
      >
        Remove
      </button>
    </div>
  );
}
