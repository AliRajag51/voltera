import ChristmasHome from "@/app/christmas/ChristmasHome";
import GiftOffer from "@/app/christmas/GiftOffer";
import HomeSections from "@/components/HomeSections";
import AnimatedIcon from "@/components/AnimatedIcon";
import HeroVialStage from "@/components/HeroVialStage";
import TestingBadge from "@/components/TestingBadge";
import BogoCountdown from "@/components/sales/BogoCountdown";
import { getCatalog } from "@/lib/wp/catalog";
import { getCampaign } from "@/lib/wp/daily-drops";
import { pageSeo } from "@/lib/wp/seo";

import {
  ArrowUpRight,
} from "lucide-react";
import Link from "next/link";

const trustPoints = [
  { value: "99%+", label: "Purity", icon: "/icons/content.json" },
  { value: "Same-Day", label: "Shipping", icon: "/icons/truck.json" },
  { value: "US Lab", label: "Tested", icon: "/icons/sterility.json" },
];

export const generateMetadata = pageSeo("home", "/");

export default async function HomePage() {
  const { on, now, drops } = await getCampaign(await getCatalog().catch(() => []));
  if (on) return <ChristmasHome now={now} drops={drops} />;

  return (
    <main className="section-flow">
      <section
        aria-labelledby="hero-heading"
        className="voltera-floating-hero text-primary-dark relative isolate w-full overflow-hidden max-lg:flex max-lg:flex-col"
      >
        <div className="mx-auto grid w-full max-w-7xl items-center gap-3 px-4 pt-[84px] pb-2 max-lg:flex max-lg:flex-1 max-lg:flex-col max-lg:items-stretch sm:gap-5 sm:px-6 sm:pt-28 sm:pb-5 lg:min-h-[clamp(37rem,49vw,49rem)] lg:grid-cols-[minmax(0,1.06fr)_minmax(0,1fr)] lg:gap-8 lg:px-8 lg:pt-28 lg:pb-12">
          <div className="hero-copy w-full max-w-[640px] min-w-0">
            <div className="mb-4 flex flex-wrap items-stretch min-[360px]:flex-nowrap gap-2 sm:mb-6 sm:gap-4">
              <TestingBadge />
              <BogoCountdown />
            </div>

            <h1
              id="hero-heading"
              data-hero-heading
              className="font-heading text-[clamp(1.6rem,9vw,4.1rem)] leading-[1.06] font-semibold tracking-[-0.04em] lg:text-[clamp(2.65rem,4.5vw,4.1rem)]"
            >
              <span className="block whitespace-nowrap">Purity Verified</span>
              <span className="hero-gradient-text block whitespace-nowrap">
                Research Peptides
              </span>
            </h1>

            <p
              data-hero-description
              className="text-primary-dark/80 mt-3 max-w-[46ch] text-base leading-[1.55] sm:mt-5 sm:text-lg sm:leading-[1.6] lg:text-[22px]"
            >
              Uncompromising standards. Independently tested by accredited US
              laboratories. A COA for every batch.
            </p>

            <div
              data-hero-buttons
              className="mt-5 grid grid-cols-2 gap-3 sm:mt-7 sm:flex sm:gap-4"
            >
              <Link
                href="/shop"
                className="hero-btn hero-btn-navy inline-flex h-12 items-center justify-center gap-1.5 rounded-full px-2 text-sm font-bold whitespace-nowrap min-[360px]:text-[15px] sm:h-14 sm:gap-3 sm:px-8 sm:text-base"
              >
                Shop Peptides
                <ArrowUpRight
                  size={18}
                  strokeWidth={2.2}
                  aria-hidden="true"
                  className="shrink-0"
                />
              </Link>
              <Link
                href="/coa"
                className="hero-btn hero-btn-outline inline-flex h-12 items-center justify-center gap-1.5 rounded-full px-2 text-sm font-bold whitespace-nowrap min-[360px]:text-[15px] sm:h-14 sm:gap-3 sm:px-8 sm:text-base"
              >
                View COA
                <ArrowUpRight
                  size={18}
                  strokeWidth={2.2}
                  aria-hidden="true"
                  className="shrink-0"
                />
              </Link>
            </div>

            <ul
              aria-label="Product and shipping standards"
              className="hero-facts mt-5 grid max-w-[35rem] grid-cols-[0.8fr_1.2fr_1fr]"
            >
              {trustPoints.map(({ value, label, icon }) => (
                <li
                  key={label}
                  className="flex min-w-0 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3"
                >
                  <AnimatedIcon
                    src={icon}
                    className="block size-8 shrink-0 sm:size-9 xl:size-11"
                  />
                  <span className="min-w-0">
                    <strong className="font-heading text-primary block text-[15px] leading-tight font-bold tracking-[-0.02em] whitespace-nowrap sm:text-[17px] xl:text-xl">
                      {value}
                    </strong>{" "}
                    <span className="text-primary-dark/80 block text-sm leading-snug">
                      {label}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <HeroVialStage />
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <GiftOffer serverNow={now} className="my-6" />
      </div>

      <HomeSections />
    </main>
  );
}
