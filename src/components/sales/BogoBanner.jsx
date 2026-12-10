import Image from "next/image";
import Link from "next/link";
import {
  ChevronRight,
  CircleCheck,
  Gift,
  ShoppingCart,
} from "lucide-react";

/* ---------------------------------------------------------------------------
   Sales page hero: explains the buy-one-get-one offer at a glance.
   Left: the headline. Right: a "you add / free" pair of vials, three steps,
   and a ladder showing that the free count scales with the order.
   --------------------------------------------------------------------------- */

const VIAL = "/products/ghk-cu-50mg.png";

const steps = [
  { icon: ShoppingCart, label: "Add any item" },
  { icon: Gift, label: "We add a matching item free" },
  { icon: CircleCheck, label: "Check out" },
];

const ladder = [1, 3, 5];

function Pips({ count }) {
  return (
    <span aria-hidden="true" className="flex flex-wrap gap-1">
      {Array.from({ length: count }, (_, index) => (
        <span
          key={`a${index}`}
          className="h-4 w-2.5 rounded-[3px] bg-[var(--navy)]"
        />
      ))}
      {Array.from({ length: count }, (_, index) => (
        <span
          key={`f${index}`}
          className="h-4 w-2.5 rounded-[3px] bg-[var(--gold)]"
        />
      ))}
    </span>
  );
}

function VialCard({ tag, free = false }) {
  return (
    <figure className="m-0 flex flex-col items-center">
      <div
        className={`relative size-28 overflow-hidden rounded-[20px] shadow-[0_14px_30px_rgba(21,46,77,0.18)] sm:size-32 lg:size-[154px] ${
          free ? "ring-2 ring-[var(--gold)] ring-offset-2" : ""
        }`}
      >
        <Image
          src={VIAL}
          alt=""
          fill
          sizes="128px"
          className="object-cover"
        />
      </div>

      <figcaption
        className={`mt-2 rounded-full px-3.5 py-1 font-sans text-[11px] font-bold tracking-[0.1em] uppercase ${
          free
            ? "bg-[var(--gold)] text-white"
            : "border border-[var(--hairline)] bg-white text-[var(--navy)]"
        }`}
      >
        {tag}
      </figcaption>
    </figure>
  );
}

export default function BogoBanner() {
  return (
    <header className="page-hero-background border-border relative isolate overflow-hidden border-b px-4 pt-28 pb-10 sm:px-6 sm:pt-32 lg:px-8 lg:pt-[168px] lg:pb-14">
      <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:items-start lg:gap-12">
        {/* LEFT: headline. On desktop the breadcrumb and badge sit above the
            vial card so the headline lines up with its top edge. */}

        <div className="lg:-mt-[87px]">
          <nav
            aria-label="Breadcrumb"
            className="text-ng-data text-muted mb-4 flex flex-wrap items-center gap-2 font-sans"
          >
            <Link
              href="/"
              className="transition-colors duration-300 hover:text-[var(--gold-deep)]"
            >
              Home
            </Link>
            <ChevronRight size={13} strokeWidth={1.8} aria-hidden="true" />
            <span aria-current="page" className="text-primary font-semibold">
              Sales &amp; Offers
            </span>
          </nav>

          <span className="inline-flex items-center rounded-full border border-[#D8B46A]/60 bg-[#FFF3D6] px-3.5 py-1.5 font-sans text-[11px] font-bold tracking-[0.16em] text-[#8A6418] uppercase">
            Limited time offer
          </span>

          <h1 className="font-heading text-primary mt-5 text-[clamp(34px,5vw,60px)] leading-[1.05] font-semibold tracking-[-0.045em]">
            Buy 1, Get 1{" "}
            <span className="text-[var(--gold-deep)]">Free.</span>
          </h1>

          <p className="text-muted mt-4 max-w-[46ch] font-sans text-[16px] leading-[1.7]">
            Every item doubles automatically. No code needed. Add any item and
            a matching one lands in your cart free.
          </p>

          <Link
            href="#sale-products"
            className="bg-primary hover:bg-primary-light mt-7 inline-flex h-12 items-center justify-center gap-2 rounded-full px-7 font-sans text-[14px] font-semibold text-white transition-colors"
          >
            Shop now
            <ChevronRight size={17} aria-hidden="true" />
          </Link>

          <p className="text-primary mt-4 font-sans text-[13px] font-bold">
            Research Supplies excluded. Free item matches the item and strength added.
            Research use only.
          </p>
        </div>

        {/* RIGHT: how it works */}

        <div className="grid gap-3">
          <div className="border-primary/10 rounded-[22px] border bg-white/85 px-5 pt-6 pb-5 backdrop-blur-sm">
            <div className="flex items-end justify-center gap-6 sm:gap-10">
              <VialCard tag="You add" />
              <span
                aria-hidden="true"
                className="font-heading text-primary/40 mb-12 text-3xl sm:mb-14 lg:mb-16"
              >
                +
              </span>
              <VialCard tag="Free" free />
            </div>

            <ol className="border-primary/10 m-0 mt-5 grid list-none grid-cols-3 border-t p-0 pt-4">
              {steps.map(({ icon: Icon, label }, index) => (
                <li
                  key={label}
                  className={`flex flex-col items-center gap-1.5 px-2 text-center ${
                    index > 0 ? "border-primary/10 border-l" : ""
                  }`}
                >
                  <Icon
                    size={22}
                    strokeWidth={1.6}
                    aria-hidden="true"
                    className="text-[var(--gold-deep)]"
                  />
                  <span className="text-primary font-sans text-[12px] leading-snug font-medium">
                    {label}
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="border-primary/10 rounded-[22px] border bg-white/85 p-5 backdrop-blur-sm">
            <p className="m-0 font-sans text-[11px] font-bold tracking-[0.16em] text-[var(--gold-deep)] uppercase">
              No limit
            </p>

            <h2 className="font-heading text-primary mt-1 text-[22px] leading-tight font-semibold tracking-[-0.03em]">
              The more you add, the more you get free
            </h2>

            <p className="text-muted m-0 mt-1 font-sans text-[13px]">
              Buy 2, get 2 free. Buy 3, get 3 free, and so on.
            </p>

            <ul className="m-0 mt-4 list-none space-y-2.5 p-0">
              {ladder.map((count) => (
                <li
                  key={count}
                  className="border-primary/10 flex items-center justify-between gap-4 border-b pb-2.5 last:border-b-0 last:pb-0"
                >
                  <Pips count={count} />
                  <span className="text-muted shrink-0 font-sans text-[13px]">
                    Add {count} ·{" "}
                    <strong className="text-primary font-semibold">
                      take home {count * 2}
                    </strong>
                  </span>
                </li>
              ))}
            </ul>

            <p className="text-muted m-0 mt-4 flex items-center justify-center gap-4 font-sans text-[12px]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-2 rounded-[2px] bg-[var(--navy)]" />
                You add
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-2 rounded-[2px] bg-[var(--gold)]" />
                Free
              </span>
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
