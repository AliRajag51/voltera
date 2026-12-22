import { CreditCard } from "lucide-react";

// Turn off (false) once card payments are back. Also set Zelle, Cash App and
// Venmo back to 5% in WordPress (ELEX discount per payment method).
export const CARD_PAYMENTS_DOWN = true;

/** Slim notice above the sale bar while card processing is down. */
export default function PaymentNotice() {
  if (!CARD_PAYMENTS_DOWN) return null;

  return (
    <div
      role="status"
      className="relative z-40 bg-[#FFF7E8] text-[var(--navy)] border-b border-[#E8C77B]/60"
    >
      <p className="mx-auto flex max-w-7xl items-center justify-center gap-2.5 px-4 py-2.5 text-center text-[13px] leading-snug sm:px-6 lg:px-8">
        <CreditCard size={16} aria-hidden="true" className="hidden shrink-0 text-[#C9953D] sm:block" />
        <span>
          Card payments are briefly unavailable while we work with our processor. You can still check out with{" "}
          <strong>Zelle, Cash App or Venmo</strong>, and save <strong>10%</strong> while you do.
        </span>
      </p>
    </div>
  );
}
