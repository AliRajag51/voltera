import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ChevronRight } from "lucide-react";
import BogoEnds from "./BogoEnds";
import { bogoEnded } from "@/lib/bogo-end";
import { GIFT_TIERS } from "@/data/gift-tiers";
import { PROMO_NAME, PROMO_PERCENT, promoLive } from "@/lib/promo";

/* ---------------------------------------------------------------------------
   Sales page hero: one navy panel, lit like the product photography.
   Headline on the left, the pair of vials on the right, and what the offer
   adds up to along the bottom.

   The wording is the launch offer's: buy one, get the same one free, added to
   the cart automatically.
   --------------------------------------------------------------------------- */

const VIAL = "/pngs/vials/vls-3rt.png";

const deals = [
  { add: 1, take: 2 },
  { add: 3, take: 6 },
  { add: 5, take: 10 },
];

function Vial({ free = false, className = "" }) {
  return (
    <div className={`relative ${className}`}>
      <div
        aria-hidden="true"
        className="absolute inset-x-[-12%] -bottom-2 h-6 rounded-[50%] bg-[#010a24]/70 blur-md"
      />
      <Image
        src={VIAL}
        alt=""
        width={444}
        height={916}
        sizes="(max-width: 640px) 110px, 170px"
        priority
        className="relative h-auto w-full"
      />
      {free && (
        <span className="absolute -top-3 -right-7 grid size-16 rotate-[10deg] place-items-center rounded-full bg-[image:var(--gold-metal)] font-sans text-[15px] font-extrabold tracking-wide text-[#3d2807] shadow-[0_8px_20px_rgba(1,10,36,0.45)] sm:-top-4 sm:-right-10 sm:size-20 sm:text-[19px]">
          FREE
        </span>
      )}
    </div>
  );
}

function BogoPanel() {
  return (
    <div className="relative isolate overflow-hidden rounded-[28px] bg-[#061538] bg-[radial-gradient(90%_55%_at_50%_72%,#2f62b8_0%,#163a7f_42%,transparent_82%)] md:bg-[radial-gradient(60%_85%_at_76%_46%,#2f62b8_0%,#163a7f_38%,transparent_78%)] text-white shadow-[0_24px_60px_rgba(11,28,62,0.22)] sm:rounded-[36px]">
      <div className="grid items-center gap-6 px-6 pt-9 sm:px-12 sm:pt-12 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:px-16 lg:pt-14">
        {/* OFFER */}

        <div className="md:pb-12 lg:pb-14">
          <p className="m-0 font-sans text-[17px] font-semibold text-[#F1CA7D] sm:text-[20px]">
            <BogoEnds fallback="Limited time offer">Limited time offer · Ends Dec 31, 11:59 PM PT</BogoEnds>
          </p>

          <h1 className="font-heading mt-3 text-[clamp(44px,6.4vw,84px)] leading-[0.98] font-semibold tracking-[-0.045em] text-white">
            <span className="block whitespace-nowrap">Buy 1,</span>
            <span className="block whitespace-nowrap">
              Get 1 <span className="text-[#F1CA7D]">Free.</span>
            </span>
          </h1>

          <p className="mt-5 max-w-[40ch] font-sans text-[16px] leading-[1.6] text-[#D5E1F5] sm:text-[17px]">
            Every item you add comes with a matching one free. It appears
            in your cart automatically. No code needed.
          </p>

          <Link
            href="#sale-products"
            className="mt-7 inline-flex h-13 items-center justify-center gap-2.5 rounded-full bg-[image:var(--gold-highlight)] px-8 font-sans text-[15px] font-bold text-[#2e1f06] shadow-[0_10px_26px_rgba(1,10,36,0.35)] transition-[filter] hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            Shop the offer
            <ArrowDown size={17} aria-hidden="true" />
          </Link>

          <p className="m-0 mt-5 max-w-[46ch] font-sans text-[13px] leading-[1.6] text-[#B9CAE6]">
            Research Supplies excluded. Free item matches the item and
            strength added. Research use only.
          </p>
        </div>

        {/* THE PAIR */}

        <div
          role="img"
          aria-label="Two vials side by side, the second one free"
          className="flex items-end justify-center gap-5 pt-5 pb-9 sm:gap-8 md:gap-5 lg:gap-8 lg:pb-12"
        >
          <Vial className="w-[104px] sm:w-[136px] md:w-[104px] lg:w-[160px]" />
          <span
            aria-hidden="true"
            className="font-heading self-center text-4xl font-medium text-white/80 sm:text-5xl"
          >
            +
          </span>
          <Vial free className="w-[104px] sm:w-[136px] md:w-[104px] lg:w-[160px]" />
        </div>
      </div>

      {/* WHAT IT ADDS UP TO */}

      <ul className="m-0 grid list-none grid-cols-3 border-t border-white/15 bg-[#04102c]/55 p-0">
        {deals.map(({ add, take }) => (
          <li
            key={take}
            className="flex flex-col items-center gap-0.5 border-l border-white/15 px-2 py-4 text-center first:border-l-0 sm:flex-row sm:justify-center sm:gap-3 sm:py-5"
          >
            <span className="font-heading text-[19px] leading-tight font-semibold tracking-[-0.02em] text-white sm:text-[24px]">
              Add {add}
            </span>
            <span className="font-sans text-[13px] font-semibold text-[#F1CA7D] sm:text-[16px]">
              take home {take}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The sitewide promotion after the BOGO, with no end date (client, 2027-01-01). */
function PromoPanel() {
  const levels = GIFT_TIERS.map(([level]) => `$${level}`);
  const points = [
    [`${PROMO_PERCENT}% off`, "everything, at checkout"],
    ["Free gifts", `at ${levels.slice(0, -1).join(", ")} and ${levels.at(-1)}`],
    ["Free shipping", `from $${GIFT_TIERS[0][0]}`],
  ];
  return (
    <div className="relative isolate overflow-hidden rounded-[28px] bg-[#061538] bg-[radial-gradient(90%_55%_at_50%_72%,#2f62b8_0%,#163a7f_42%,transparent_82%)] md:bg-[radial-gradient(60%_85%_at_76%_46%,#2f62b8_0%,#163a7f_38%,transparent_78%)] text-white shadow-[0_24px_60px_rgba(11,28,62,0.22)] sm:rounded-[36px]">
      <div className="px-6 pt-9 pb-9 sm:px-12 sm:pt-12 sm:pb-12 lg:px-16 lg:pt-14 lg:pb-14">
        <p className="m-0 font-sans text-[17px] font-semibold text-[#F1CA7D] sm:text-[20px]">{PROMO_NAME}</p>
        <h1 className="font-heading mt-3 text-[clamp(44px,6.4vw,84px)] leading-[0.98] font-semibold tracking-[-0.045em] text-white">
          <span className="block whitespace-nowrap">{PROMO_PERCENT}% off</span>
          <span className="block whitespace-nowrap text-[#F1CA7D]">everything.</span>
        </h1>
        <p className="mt-5 max-w-[46ch] font-sans text-[16px] leading-[1.6] text-[#D5E1F5] sm:text-[17px]">
          Applied automatically at checkout. No code needed. On top of it, Voltera Gift
          Rewards: choose a free gift at every spend level, with free Reconstitution Water
          and free shipping.
        </p>
        <Link
          href="#sale-products"
          className="mt-7 inline-flex h-13 items-center justify-center gap-2.5 rounded-full bg-[image:var(--gold-highlight)] px-8 font-sans text-[15px] font-bold text-[#2e1f06] shadow-[0_10px_26px_rgba(1,10,36,0.35)] transition-[filter] hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          Shop the sale
          <ArrowDown size={17} aria-hidden="true" />
        </Link>
        <p className="m-0 mt-5 max-w-[46ch] font-sans text-[13px] leading-[1.6] text-[#B9CAE6]">
          Spend levels count your products after all discounts. For laboratory research use only.
        </p>
      </div>
      <ul className="m-0 grid list-none grid-cols-3 border-t border-white/15 bg-[#04102c]/55 p-0">
        {points.map(([big, small]) => (
          <li key={big} className="flex flex-col items-center gap-0.5 border-l border-white/15 px-2 py-4 text-center first:border-l-0 sm:flex-row sm:justify-center sm:gap-3 sm:py-5">
            <span className="font-heading text-[19px] leading-tight font-semibold tracking-[-0.02em] text-white sm:text-[24px]">{big}</span>
            <span className="font-sans text-[13px] font-semibold text-[#F1CA7D] sm:text-[16px]">{small}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** `lead` goes above the offer panel; `panel` replaces it (the Christmas page). */
export default function BogoBanner({ lead = null, panel = <BogoPanel /> }) {
  return (
    <header className="page-hero-background px-2.5 pt-[104px] sm:px-6 sm:pt-[116px] lg:px-10">
      <div className="mx-auto max-w-7xl">
        <nav
          aria-label="Breadcrumb"
          className="text-ng-data text-muted mb-4 flex flex-wrap items-center gap-2 px-2 font-sans sm:px-0"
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

        {lead}

        {/* Left out of the page once the BOGO has ended, so it never shows. */}
        {!bogoEnded() ? panel : promoLive() ? <PromoPanel /> : null}
      </div>
    </header>
  );
}
