"use client";

import Link from "next/link";
import { useCampaignLinks } from "@/app/christmas/draft";
import { useCatalog } from "@/context/CatalogContext";
import { ArrowRight, Clock, Gift, Sparkles, Truck, Wallet } from "lucide-react";
import BogoEnds, { BOGO_ENDS_TEXT } from "@/components/sales/BogoEnds";
import { GIFT_TIERS } from "@/data/gift-tiers";
import { PROMO_NAME, PROMO_PERCENT, promoLive } from "@/lib/promo";

/*
 * Client, 2027-01-01: Voltera Gift Rewards first, free shipping third. The
 * levels come from GIFT_TIERS, the same list WordPress uses.
 */
const levels = GIFT_TIERS.map(([level]) => `${level}`);
const benefits = [
  {
    title: "Free gifts",
    description: `1 gift at each level: ${levels.join(", ")}`,
    gift: "Voltera Gift Rewards",
    icon: Gift,
  },
  {
    // 10% again now card payments are back (client, 2026-12-31); WordPress: ELEX discount per payment method.
    title: "Extra 10%",
    description: "With Venmo, Cash App or Zelle",
    icon: Wallet,
  },
  {
    title: "Free shipping",
    description: "Ground at $150+, two-day at $250+",
    gift: "+ free Reconstitution Water",
    icon: Truck,
  },
];

/** `christmas` is the same bar in Christmas colours. */
export default function AnnouncementBar({ christmas = false }) {
  const links = useCampaignLinks();
  // After the BOGO ends the bar keeps its other perks; nothing about BOGO stays.
  const { bogoEnded, giftDay } = useCatalog();
  const BadgeIcon = christmas ? Gift : Sparkles;

  return (
    <aside
      aria-label={bogoEnded ? (promoLive() ? `${PROMO_NAME}: ${PROMO_PERCENT}% off` : "Current offers") : "Buy one, get one free offer"}
      className={`sale-bar relative isolate z-40 overflow-hidden text-white ${
        christmas ? "sale-bar--christmas" : ""
      }`}
    >
      <div className="relative z-10 mx-auto flex max-w-7xl flex-col gap-3.5 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:px-8">
        {bogoEnded && promoLive() && (
        <div className="min-w-0 lg:max-w-[25rem]">
          <p className="sale-bar-badge inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold tracking-[0.12em] text-[var(--navy)] uppercase">
            <Sparkles size={14} aria-hidden="true" />
            {PROMO_NAME}
          </p>
          <p className="font-heading mt-2 text-[26px] leading-[1.15] font-bold tracking-[-0.03em] whitespace-nowrap xl:text-[30px]">
            {PROMO_PERCENT}% off <span className="sale-bar-free">everything.</span>
          </p>
          <p className="mt-1 text-xs leading-snug text-white/80 xl:text-[13px]">
            Applied automatically at checkout. No code needed.
          </p>
        </div>
        )}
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
                      <span className="sale-bar-gift mt-0.5 block font-bold">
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
            {christmas && (
              <p className="inline-flex items-center gap-1.5 text-[13px] font-bold whitespace-nowrap text-[#f5d694]">
                <Gift size={15} aria-hidden="true" />
                9 Days. 9 Mystery Offers.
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
