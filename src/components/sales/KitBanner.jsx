"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Droplet } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { KIT_OFFERS_ENABLED, KIT_OPTIONS } from "@/data/kit";

/*
 * Sales page: introduces Build Your Own Kit under the BOGO panel.
 *
 * The kit percentages and the free Bac Water appear by themselves once
 * KIT_OFFERS_ENABLED is on, that is, once WooCommerce really gives them.
 */

const VIALS = [
  { src: "/pngs/vials/ghk-cu.png", className: "w-[60px] sm:w-[74px]" },
  {
    src: "/pngs/vials/vls-3rt.png",
    className: "z-10 -mx-2 w-[72px] sm:w-[90px]",
  },
  { src: "/pngs/vials/tesamorelin.png", className: "w-[60px] sm:w-[74px]" },
];

export default function KitBanner({ bogoOffer = null }) {
  const { items = [] } = useCart();
  // As in the kit builder: the shopper's own cart is the last word.
  const offer = items.some((item) => item.autoFree) ? "match" : bogoOffer;
  const saves = KIT_OFFERS_ENABLED || Boolean(offer);

  // Only once WooCommerce really adds a free match for every item.
  const freeLabel = (size) => (offer === "match" ? `+${size} free` : "");

  return (
    <section
      aria-labelledby="kit-banner-heading"
      className="px-2.5 pt-4 sm:px-6 sm:pt-6 lg:px-10"
    >
      <div className="relative mx-auto grid max-w-7xl items-center gap-x-6 gap-y-5 overflow-hidden rounded-[26px] border border-[#D8A94F] bg-[linear-gradient(105deg,#FBFDFF_0%,#EAF3FC_55%,#F6FAFF_100%)] p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:px-9 xl:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
        <div className="min-w-0">
          <p className="m-0 font-sans text-xs font-bold tracking-wider text-[#80590F] uppercase">
            Build Your Own Kit
          </p>

          <h2
            id="kit-banner-heading"
            className="font-heading text-primary mt-3 text-[clamp(28px,3vw,38px)] leading-[1.08] font-semibold tracking-[-0.035em] text-balance"
          >
            {saves ? "Mix, Match & Save." : "Mix & Match."}
          </h2>

          <p className="text-muted m-0 mt-2.5 max-w-[38ch] font-sans text-[15px] leading-[1.6]">
            Buying 5 or more? Pick a kit size, then mix and match the products
            you want.
          </p>

          {KIT_OFFERS_ENABLED && (
            <p className="m-0 mt-3 flex items-center gap-2 font-sans text-[14px] font-semibold text-[#8A6418]">
              <Droplet size={17} aria-hidden="true" className="shrink-0" />
              Free 10ml Bac Water with every kit
            </p>
          )}
        </div>

        <div aria-hidden="true" className="hidden items-end xl:flex">
          {VIALS.map((vial) => (
            <Image
              key={vial.src}
              src={vial.src}
              alt=""
              width={444}
              height={916}
              sizes="90px"
              className={`relative h-auto drop-shadow-[0_10px_14px_rgba(21,46,77,0.22)] ${vial.className}`}
            />
          ))}
        </div>

        <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0">
          {KIT_OPTIONS.map((kit) => (
            <li
              key={kit.id}
              className="flex min-w-0 flex-col items-center rounded-2xl border border-[#CADCEE] bg-white px-2 py-3 text-center shadow-sm sm:min-w-[146px] sm:px-4"
            >
              <span className="font-sans text-[14px] font-semibold text-[#5b6b7c]">
                {kit.name}
              </span>
              <span className="font-heading text-primary mt-0.5 text-[26px] leading-tight font-semibold tracking-[-0.03em] whitespace-nowrap sm:text-[30px]">
                {kit.size} items
              </span>
              {kit.discount > 0 && (
                <span className="text-primary font-sans text-[14px] font-medium">
                  Save {kit.discount}%
                </span>
              )}
              {freeLabel(kit.size) && (
                <span className="mt-1.5 rounded-full bg-[#FFF3D6] px-2.5 py-1 font-sans text-xs leading-tight font-bold text-[#80590F]">
                  {freeLabel(kit.size)}
                </span>
              )}
            </li>
          ))}
        </ul>

        <Link
          href="/build-your-own-kit"
          className="bg-primary hover:bg-primary-light inline-flex h-13 items-center justify-center gap-2.5 rounded-full px-8 font-sans text-[15px] font-bold whitespace-nowrap text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--gold-deep)]"
        >
          Build your kit
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
