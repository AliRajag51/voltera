"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Gift } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useCatalog } from "@/context/CatalogContext";
import { GIFT_TIERS, giftName } from "@/data/gift-tiers";
import { PROMO_PERCENT, REWARD_PERKS, promoLive } from "@/lib/promo";

/*
 * Voltera Gift Rewards: a free gift at each spend level, in a section of its own
 * on the home and sales pages. Ongoing, with no end date, whatever the sitewide
 * promotion (client, 2027-01-01). Shown only while WordPress has the offer open
 * to this visitor (giftDay). The gifts are chosen in the cart (components/cart/GiftLadder.jsx).
 */

/** To the gifts when there is something in the cart, else to the shop. */
function OfferButton() {
  const { items, openCart } = useCart();
  const className =
    "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-(image:--gold-highlight) px-6 font-sans text-[15px] font-bold whitespace-nowrap text-[#2e1f06] transition hover:brightness-107 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white sm:w-auto";
  if (items.length) {
    return (
      <button type="button" onClick={openCart} className={className}>
        <Gift size={18} strokeWidth={2} aria-hidden="true" />
        See your free gifts
      </button>
    );
  }
  return (
    <Link href="/shop" className={className}>
      Start shopping
      <ArrowUpRight size={18} strokeWidth={2.2} aria-hidden="true" />
    </Link>
  );
}

// The pages still pass serverNow; nothing here counts down any more.
export default function GiftOffer({ className = "" }) {
  const { giftDay, products } = useCatalog();
  if (!giftDay || !products.length) return null;

  const byId = new Map(
    products.flatMap((product) =>
      (product.variants || []).map((variant) => [Number(variant.wooId), { product, variant }]),
    ),
  );

  return (
    <section
      aria-labelledby="gift-offer-heading"
      style={{ "--accent": "#ffe1a0", "--ink": "#fff", "--soft": "rgb(255 255 255 / 0.88)" }}
      className={`rounded-[26px] bg-[linear-gradient(125deg,#061538_0%,#163a7f_60%,#2f62b8_100%)] p-5 text-white shadow-[0_0_0_3px_var(--gold-light),0_20px_44px_-18px_rgb(6_21_56/0.6)] sm:p-7 ${className}`}
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <p className="m-0 inline-flex items-center gap-2 font-sans text-[15px] font-bold text-[#ffe1a0]">
            <Gift size={17} strokeWidth={2.2} aria-hidden="true" />
            Voltera Gift Rewards{promoLive() ? ` · on top of ${PROMO_PERCENT}% off` : ""}
          </p>
          <h2
            id="gift-offer-heading"
            className="font-heading mt-1.5 mb-0 text-[26px] leading-[1.12] font-semibold tracking-[-0.035em] text-balance text-white sm:text-[34px]"
          >
            Spend more, choose more free gifts
          </h2>
        </div>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
          <OfferButton />
        </div>
      </div>

      <ol className="m-0 mt-6 grid list-none grid-cols-1 gap-3.5 p-0 md:grid-cols-2 lg:gap-4">
        {GIFT_TIERS.map(([level, ids], i) => {
          const gifts = ids.map((id) => ({ id, ...byId.get(id) })).filter((gift) => gift.product);
          return (
            <li key={level} className="rounded-[20px] border border-white/20 bg-white/8 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-heading m-0 text-[21px] leading-tight font-semibold tracking-tight text-white sm:text-[24px]">
                  Spend ${level}
                </h3>
                <span className="shrink-0 rounded-full bg-(image:--gold-highlight) px-3.5 py-1.5 font-sans text-[14px] leading-none font-bold text-[#2e1f06]">
                  {i + 1} free gift{i ? "s" : ""}
                </span>
              </div>
              <p className="mt-1 mb-0 font-sans text-[14px] text-white/85">
                {i ? "Choose 1 more" : "Choose 1"} from these {gifts.length}
              </p>
              {REWARD_PERKS[level] && (
                <p className="mt-1 mb-0 font-sans text-[13px] font-semibold text-[#ffe1a0]">+ {REWARD_PERKS[level]}</p>
              )}
              <ul className="m-0 mt-3.5 grid list-none grid-cols-3 gap-x-2.5 gap-y-3.5 p-0">
                {gifts.map(({ id, product, variant }) => (
                  <li key={id} className="min-w-0 xl:flex xl:items-center xl:gap-3">
                    <span className="relative block aspect-square w-full shrink-0 overflow-hidden rounded-xl bg-[#edf5fd] xl:w-[76px]">
                      {variant.image && (
                        <Image
                          src={variant.image}
                          alt=""
                          fill
                          sizes="(min-width: 1280px) 76px, (min-width: 768px) 15vw, 30vw"
                          className="object-cover"
                        />
                      )}
                    </span>
                    <span className="mt-1.5 block min-w-0 font-sans text-[12.5px] leading-snug font-semibold [overflow-wrap:anywhere] text-white xl:mt-0 xl:text-[13px]">
                      {giftName(product, variant)}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>

      <p className="mt-4 mb-0 font-sans text-[13px] leading-relaxed text-white/85">
        Each level unlocks 1 free gift from its own list, for a total of {GIFT_TIERS.length} free
        gifts at ${GIFT_TIERS.at(-1)[0]}. Choose your gifts in the cart. Levels count your products
        after all discounts. Reconstitution Water does not add up: the 10ml replaces the 3ml from ${GIFT_TIERS[1][0]}.{" "}
        <span className="font-semibold text-[#ffe1a0]">For laboratory research use only.</span>
      </p>
    </section>
  );
}
