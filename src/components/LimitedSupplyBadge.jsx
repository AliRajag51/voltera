import { isLimitedSupply } from "@/lib/limited-supply";

/**
 * "Limited supply remaining" on the products the client picked
 * (src/lib/limited-supply.js). short: "Limited supply" on phones, where a
 * product card is narrow.
 */
export default function LimitedSupplyBadge({ slug, short = false, className = "" }) {
  if (!isLimitedSupply(slug)) return null;
  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-lg border border-[#f3b25a]/70 bg-[#fff4e2] px-2.5 py-1.5 font-sans text-[10px] leading-none font-bold tracking-wide whitespace-nowrap text-[#9a4b06] shadow-[0_3px_10px_rgba(154,75,6,0.14)] sm:text-[11px] ${className}`}
    >
      <span aria-hidden="true" className="relative flex size-1.5">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#ef8a1c] opacity-70 motion-reduce:animate-none" />
        <span className="relative inline-flex size-1.5 rounded-full bg-[#e0700b]" />
      </span>
      {short ? (
        <>
          LIMITED SUPPLY<span className="hidden sm:inline"> REMAINING</span>
        </>
      ) : (
        "LIMITED SUPPLY REMAINING"
      )}
    </span>
  );
}
