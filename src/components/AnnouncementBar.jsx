"use client";

import Link from "next/link";
import { useCampaignLinks } from "@/app/christmas/draft";
import { useCatalog } from "@/context/CatalogContext";
import { ArrowRight, Clock, Gift, Sparkles, Truck, Wallet, Zap } from "lucide-react";
import BogoEnds, { BOGO_ENDS_TEXT } from "@/components/sales/BogoEnds";

const benefits = [
  {
    // 10% until the store moves to Prism (client, 2026-12-27); WordPress: ELEX discount per payment method.
    title: "Extra 10%",
    description: "With Venmo, Cash App or Zelle",
    icon: Wallet,
  },
  {
    title: "$150+",
    description: "Free ground shipping",
    gift: "+ 3ml Reconstitution Water",
    icon: Truck,
  },
  {
    title: "$250+",
    description: "Free two-day shipping",
    gift: "+ 10ml Reconstitution Water",
    icon: Zap,
  },
];

// Falling snowflakes. Fixed positions so server and client render the same.
const snowflakes = Array.from({ length: 46 }, (_, i) => ({
  left: `${(i * 37.7) % 100}%`,
  top: `${(i * 23.3) % 100}%`,
  size: `${8 + ((i * 5) % 4) * 2.5}px`,
  fade: [0.9, 0.35, 0.65, 0.2, 0.5][i % 5],
  duration: `${8 + (i % 6)}s`,
  delay: `${-(i * 1.7)}s`,
  drift: `${(i % 2 === 0 ? 1 : -1) * (12 + (i % 5) * 6)}px`,
}));

/** `christmas` is the same bar in Christmas colours. */
export default function AnnouncementBar({ christmas = false }) {
  const links = useCampaignLinks();
  // After the BOGO ends the bar keeps its other perks; nothing about BOGO stays.
  const { bogoEnded, giftDay } = useCatalog();
  const BadgeIcon = christmas ? Gift : Sparkles;

  return (
    <aside
      aria-label={bogoEnded ? "Current offers" : "Buy one, get one free offer"}
      className={`sale-bar relative isolate z-40 overflow-hidden text-white ${
        christmas ? "sale-bar--christmas" : ""
      }`}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        {snowflakes.map((p, index) => (
          <span
            key={index}
            className="sale-snowflake"
            style={{
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
              animationDuration: p.duration,
              animationDelay: p.delay,
              "--drift": p.drift,
              "--fade": p.fade,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 mx-auto flex max-w-7xl flex-col gap-3.5 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:px-8">
        {!bogoEnded && (
        <div className="min-w-0 lg:max-w-[25rem]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <p className="sale-bar-badge inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold tracking-[0.12em] text-[var(--navy)] uppercase">
              <BadgeIcon size={14} aria-hidden="true" />
              {christmas ? "Christmas Offer" : "New Offer"}
            </p>
            <BogoEnds>
              <p className="sale-bar-ends inline-flex items-center gap-1.5 text-[12px] font-bold whitespace-nowrap text-[#f5d694]">
                <Clock size={13} aria-hidden="true" />
                {BOGO_ENDS_TEXT}
              </p>
            </BogoEnds>
          </div>
          <p className="font-heading mt-2 text-[26px] leading-[1.15] font-bold tracking-[-0.03em] whitespace-nowrap xl:text-[30px]">
            Buy 1, get 1 <span className="sale-bar-free">free.</span>
          </p>
          <p className="mt-1 text-xs leading-snug text-white/80 xl:text-[13px]">
            Add any {christmas ? "eligible item" : "item"} and a matching one is automatically added to your
            cart free. Research Supplies excluded.
          </p>
        </div>
        )}

        <div className="flex min-w-0 flex-col gap-3 md:flex-row md:items-center md:gap-5">
          <dl className="sale-bar-steps grid flex-1 grid-cols-3 gap-2 lg:flex lg:gap-3">
            {benefits.map(({ title, description, gift, icon: Icon }) => (
              <div
                key={title}
                className="sale-bar-step relative flex min-w-0 flex-col items-center gap-1.5 rounded-xl px-1.5 py-2.5 text-center xl:flex-row xl:gap-2.5 xl:px-3 xl:text-left"
              >
                <span
                  aria-hidden="true"
                  className="sale-bar-icon grid size-8 shrink-0 place-items-center rounded-full xl:size-9"
                >
                  <Icon size={17} />
                </span>
                <div className="min-w-0 xl:max-w-[7.2rem]">
                  <dt className="font-heading text-base leading-tight font-bold whitespace-nowrap xl:text-lg">
                    {title}
                  </dt>
                  <dd className="mt-0.5 text-[11px] leading-tight text-white/80 xl:text-xs">
                    {description}
                    {gift && (
                      <span className="sale-bar-gift mt-0.5 block font-bold xl:whitespace-nowrap">
                        {gift}
                      </span>
                    )}
                  </dd>
                </div>
              </div>
            ))}
          </dl>

          <div
            className={`flex shrink-0 items-center ${
              christmas || giftDay ? "flex-col gap-2" : "gap-5 md:flex-col md:gap-0"
            }`}
          >
            {(christmas || giftDay) && (
              <p className="inline-flex items-center gap-1.5 text-[13px] font-bold whitespace-nowrap text-[#f5d694]">
                <Gift size={15} aria-hidden="true" />
                {giftDay ? "Free gifts from $100" : "9 Days. 9 Mystery Offers."}
              </p>
            )}
            <Link
              href={christmas ? links.sales : "/sales"}
              className={`sale-bar-cta inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-bold whitespace-nowrap text-[var(--navy)] md:flex-none ${
                christmas ? "snow-cap w-full md:w-auto" : giftDay ? "w-full md:w-auto" : "flex-1"
              }`}
            >
              Shop the sale
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </aside>
  );
}
