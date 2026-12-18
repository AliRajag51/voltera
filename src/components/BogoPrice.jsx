import { Gift } from "lucide-react";

/*
 * The BOGO price, as every product card shows it: the full price struck out,
 * half of it in red as the price per vial, and a "Buy 1, get 1 free" tag.
 * Callers decide whether the offer applies (useCatalog().isBogo). What the
 * customer pays (cart, Add to Cart totals) stays the full price.
 */

const money = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

// Two vials for the price of one: half, rounded down to the cent
// ($64.99 -> $32.49, never $32.50).
export const perVial = (price) => Math.floor((Number(price) * 100) / 2) / 100;

const SIZES = {
  // Search results, cart suggestions: one line, no tag.
  sm: { was: "text-[12px]", now: "text-[15px]", unit: "text-[11px]", tag: null },
  // Product cards.
  md: {
    was: "text-[12px] sm:text-[16px]",
    now: "text-[18px] sm:text-[24px]",
    unit: "text-[11px] sm:text-[13px]",
    tag: "mt-1.5 text-[10.5px] sm:mt-2 sm:text-[11.5px]",
  },
  // Product page, Quick View, featured product.
  lg: {
    was: "text-[15px] sm:text-[19px]",
    now: "text-[28px] sm:text-[36px]",
    unit: "text-[13px] sm:text-[15px]",
    tag: "mt-2.5 text-[12px] sm:text-[13px]",
  },
};

export default function BogoPrice({ price, size = "md", dark = false, className = "" }) {
  const s = SIZES[size] ?? SIZES.md;
  const red = dark ? "text-[#ff8a9b]" : "text-[#a31f34]";

  return (
    <div className={className}>
      <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 sm:gap-x-2">
        <span className={`font-sans line-through ${dark ? "text-white/45" : "text-[#91A3AB]"} ${s.was}`}>
          {money(price)}
        </span>
        <span className={`font-sans leading-none font-extrabold tabular-nums ${red} ${s.now}`}>
          {money(perVial(price))}
        </span>
        <span className={`font-semibold ${red} ${s.unit}`}>per vial</span>
      </div>
      {s.tag && (
        <span
          className={`inline-flex items-center gap-1 rounded-md px-1.5 py-1 leading-none font-bold sm:gap-1.5 sm:px-2 ${
            dark ? "bg-emerald-400/15 text-emerald-300" : "bg-[#e9f5ee] text-[#1d6b45]"
          } ${s.tag}`}
        >
          <Gift size={13} strokeWidth={2.2} aria-hidden="true" /> Buy 1, get 1 free
        </span>
      )}
    </div>
  );
}
