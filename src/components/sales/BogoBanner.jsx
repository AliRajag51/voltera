import Link from "next/link";
import { ArrowUpRight, Gift, PackagePlus, ShoppingBag } from "lucide-react";

const steps = [
  {
    icon: ShoppingBag,
    title: "Add any item",
    text: "Pick any eligible compound from the catalog.",
  },
  {
    icon: PackagePlus,
    title: "We match it",
    text: "A matching item is added to your cart automatically.",
  },
  {
    icon: Gift,
    title: "Pay for one",
    text: "The second one comes through at no extra cost.",
  },
];

export default function BogoBanner() {
  return (
    <section
      aria-labelledby="bogo-heading"
      className="px-2.5 pt-24 sm:px-6 sm:pt-28 lg:px-10"
    >
      <div className="mx-auto max-w-7xl">
        <div className="relative overflow-hidden rounded-[26px] border border-[#D8B46A]/45 bg-[linear-gradient(135deg,#FFFBF2_0%,#FFF4DC_45%,#FDE9C4_100%)] p-6 sm:p-8 lg:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-20 size-64 rounded-full bg-[#E8C77B]/30 blur-3xl"
          />

          <div className="relative z-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D8B46A]/60 bg-white/85 px-3 py-1.5 font-sans text-[10px] leading-none font-bold tracking-[0.18em] text-[#8A6418] uppercase sm:text-[11px]">
                <Gift size={12} strokeWidth={2.4} aria-hidden="true" />
                New offer
              </span>

              <h2
                id="bogo-heading"
                className="font-heading mt-4 text-3xl font-semibold tracking-[-0.04em] text-[var(--navy)] sm:text-[42px] sm:leading-[1.05]"
              >
                Buy 1, get 1 free.
              </h2>

              <p className="text-muted mt-3 max-w-[52ch] font-sans text-[15px] leading-[1.65]">
                Add any item and a matching one is automatically added to your
                cart free. Supplies excluded.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href="#sale-products"
                  className="bg-primary hover:bg-primary-light inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 font-sans text-[13px] font-semibold text-white transition-colors duration-300"
                >
                  Shop the offer
                  <ArrowUpRight size={16} aria-hidden="true" />
                </Link>

                <p className="text-muted font-sans text-[12px]">
                  No code needed — it is applied in your cart.
                </p>
              </div>
            </div>

            <ol className="grid gap-3">
              {steps.map(({ icon: Icon, title, text }, index) => (
                <li
                  key={title}
                  className="flex items-start gap-3 rounded-[18px] border border-white/90 bg-white/80 px-4 py-3.5 backdrop-blur-sm"
                >
                  <span className="bg-primary grid size-9 shrink-0 place-items-center rounded-xl text-white">
                    <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
                  </span>

                  <span className="min-w-0">
                    <strong className="font-heading block text-[14px] font-semibold text-[var(--navy)]">
                      {index + 1}. {title}
                    </strong>

                    <span className="text-muted mt-0.5 block font-sans text-[12.5px] leading-snug">
                      {text}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
