import { CreditCard } from "lucide-react";

// Turn off (false) once card payments are back. Also set Zelle, Cash App and
// Venmo to the rate the client wants in WordPress (ELEX discount per payment method).
export const CARD_PAYMENTS_DOWN = true; // card processor down (2026-12-31): Zelle, Cash App, Venmo at 15%

/** Notice above the sale bar while card processing is down. */
export default function PaymentNotice() {
  if (!CARD_PAYMENTS_DOWN) return null;

  return (
    <div
      role="status"
      className="relative z-40 border-b-2 border-[#E2B85F] bg-[#FFF3DC] text-[var(--navy)]"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-3 px-4 py-3.5 sm:gap-4 sm:px-6 sm:py-4 lg:px-8">
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-full bg-[#C9953D] text-white sm:size-10"
        >
          <CreditCard size={20} />
        </span>
        <p className="text-left text-[14px] leading-snug sm:text-[16px]">
          <strong className="font-bold">Card payments are briefly unavailable.</strong>{" "}
          We&apos;re working with our processor to get them running again. You can still check out with{" "}
          <strong>Zelle, Cash App or Venmo</strong>, and save an extra <strong>15%</strong> while you do.
        </p>
      </div>
    </div>
  );
}
