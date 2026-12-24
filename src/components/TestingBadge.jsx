// The "8X Testing" badge. One style everywhere: landing hero, product page.
export default function TestingBadge({ className = "" }) {
  return (
    <p
      className={`hero-badge inline-flex shrink-0 items-center gap-3 rounded-[14px] px-4 py-2 sm:gap-5 sm:rounded-[16px] sm:px-6 sm:py-3 ${className}`}
    >
      <span className="hero-badge-number font-heading text-[30px] leading-none font-extrabold tracking-[-0.04em] sm:text-[48px]">
        8X
      </span>
      <span aria-hidden="true" className="hero-badge-divider h-8 w-px sm:h-10" />
      <span className="flex flex-col gap-1 sm:gap-1.5">
        <span className="font-heading text-sm leading-none font-bold tracking-[0.16em] uppercase sm:text-lg">
          Testing
        </span>
        <span className="text-muted text-xs leading-none font-medium sm:text-sm">
          For all batches
        </span>
      </span>
    </p>
  );
}
