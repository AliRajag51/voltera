import { Gift } from "lucide-react";

/** Marks the product of the day, wherever the BOGO badge would be. */
export default function DailyDropBadge({ className = "" }) {
  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-lg border border-[#FFE1A0]/70 bg-[linear-gradient(160deg,#bf2034,#8c1224)] px-2.5 py-1.5 font-sans text-[10px] leading-none font-bold tracking-wide whitespace-nowrap text-[#FFE9BD] shadow-[0_3px_10px_rgba(60,4,14,0.35)] sm:text-[11px] ${className}`}
    >
      <Gift size={12} strokeWidth={2.4} aria-hidden="true" />
      DAILY DROP
    </span>
  );
}
