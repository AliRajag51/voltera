import { Gift } from "lucide-react";

/*
 * The BOGO price, as every product card shows it:
 *
 *   $64.99 for 2 vials
 *   $32.49 per vial with BOGO
 *   [gift] Buy 1, get 1 free automatically
 *
 * Callers decide whether the offer applies (useCatalog().isBogo). What the
 * customer pays (cart, Add to Cart totals) stays the full price.
 */

const money = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

// Two vials for the price of one: half, rounded down to the cent
// ($64.99 -> $32.49, never $32.50).
export const perVial = (price) => Math.floor((Number(price) * 100) / 2) / 100;

const SIZES = {
  // Search results, cart suggestions: two short lines, no tag.
  sm: {
    total: "text-[14px]",
    totalUnit: "text-[11px]",
    each: "text-[12px]",
    eachUnit: "text-[11px]",
    gap: "mt-0.5",
    tag: null,
  },
  // Product cards.
  md: {
    total: "text-[18px] sm:text-[22px]",
    totalUnit: "text-[11.5px] sm:text-[13px]",
    each: "text-[15px] sm:text-[18px]",
    eachUnit: "text-[11.5px] sm:text-[13.5px]",
    gap: "mt-1 sm:mt-1.5",
    tag: "mt-2 flex w-full text-[10.5px] sm:mt-2.5 sm:text-[12px]",
  },
  // Product page, Quick View.
  lg: {
    total: "text-[26px] sm:text-[32px]",
    totalUnit: "text-[13px] sm:text-[15px]",
    each: "text-[19px] sm:text-[23px]",
    eachUnit: "text-[13px] sm:text-[16px]",
    gap: "mt-1.5 sm:mt-2",
    tag: "mt-3 inline-flex text-[12px] sm:text-[13.5px]",
  },
};

export default function BogoPrice({ price, size = "md", dark = false, className = "" }) {
  const s = SIZES[size] ?? SIZES.md;
  const red = dark ? "text-[#ff8a9b]" : "text-[#a31f34]";

  return (
    <div className={className}>
      <p className="flex flex-wrap items-baseline gap-x-1.5 leading-none">
        <span
          className={`font-sans font-bold tabular-nums ${dark ? "text-white" : "text-[var(--navy)]"} ${s.total}`}
        >
          {money(price)}
        </span>
        <span className={`font-medium ${dark ? "text-white/55" : "text-[#5f6f78]"} ${s.totalUnit}`}>
          for 2 vials
        </span>
      </p>
      <p className={`flex flex-wrap items-baseline gap-x-1.5 leading-none ${red} ${s.gap}`}>
        <span className={`font-sans font-semibold tabular-nums ${s.each}`}>{money(perVial(price))}</span>
        <span className={`font-semibold ${s.eachUnit}`}>per vial with BOGO</span>
      </p>
      {s.tag && (
        <span
          className={`items-center gap-1.5 rounded-md px-2 py-1.5 leading-none font-bold sm:px-2.5 ${
            dark ? "bg-emerald-400/15 text-emerald-300" : "bg-[#e9f5ee] text-[#1d6b45]"
          } ${s.tag}`}
        >
          <Gift size={13} strokeWidth={2.2} aria-hidden="true" className="shrink-0" />
          Buy 1, get 1 free automatically
        </span>
      )}
    </div>
  );
}
