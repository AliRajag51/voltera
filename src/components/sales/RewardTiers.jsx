import { Check, Truck, Zap } from "lucide-react";

/*
 * Sales page: the Reconstitution Water and free shipping rewards. WooCommerce
 * gives both itself, counting what is paid after discounts.
 *
 * Compact on purpose (client, 2027-01-01: the big cards took too much room):
 * one short heading and two slim cards side by side, also on phones.
 */

const TIERS = [
  { spend: "$150", gift: "3ml", shipping: "Free ground shipping", icon: Truck },
  { spend: "$250", gift: "10ml", shipping: "Free two-day shipping", icon: Zap, best: true },
];

function Tier({ spend, gift, shipping, icon: Icon, best = false }) {
  return (
    <li
      className={`min-w-0 rounded-2xl px-3.5 py-3 sm:px-5 sm:py-4 ${
        best
          ? "bg-[#061538] bg-[radial-gradient(80%_120%_at_90%_50%,#2f62b8_0%,#163a7f_45%,transparent_85%)] text-white"
          : "border border-[#cfe0ef] bg-[#f3f8fd] text-[var(--navy)]"
      }`}
    >
      <p className="font-heading m-0 text-[24px] leading-none font-semibold tracking-[-0.03em] sm:text-[30px]">
        {spend}
        <span className={best ? "text-[#F1CA7D]" : "text-[#ca8b30]"}>+</span>
      </p>
      <ul className="m-0 mt-2 grid list-none gap-1 p-0 font-sans text-[12.5px] leading-snug font-semibold sm:mt-2.5 sm:text-[14px]">
        <li className="flex items-start gap-1.5">
          <Check size={15} strokeWidth={2.6} aria-hidden="true" className={`mt-px shrink-0 ${best ? "text-[#F1CA7D]" : "text-[#80590F]"}`} />
          Free {gift} Reconstitution Water
        </li>
        <li className="flex items-start gap-1.5">
          <Icon size={15} strokeWidth={2.4} aria-hidden="true" className={`mt-px shrink-0 ${best ? "text-[#F1CA7D]" : "text-[#80590F]"}`} />
          {shipping}
        </li>
      </ul>
    </li>
  );
}

export default function RewardTiers() {
  return (
    <section aria-labelledby="reward-tiers-heading" className="px-2.5 pt-6 pb-2 sm:px-6 sm:pt-8 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <h2
          id="reward-tiers-heading"
          className="font-heading text-primary m-0 mb-3 px-1 text-[20px] leading-tight font-semibold tracking-[-0.02em] sm:text-[24px]"
        >
          Free Reconstitution Water and shipping
        </h2>
        <ul className="m-0 grid list-none grid-cols-2 gap-2.5 p-0 sm:gap-4">
          {TIERS.map((tier) => (
            <Tier key={tier.spend} {...tier} />
          ))}
        </ul>
        <p className="text-muted m-0 mt-2.5 px-1 font-sans text-[12.5px] leading-[1.5]">
          Added automatically. Counted after discounts. The 10ml replaces the 3ml. Research use only.
        </p>
      </div>
    </section>
  );
}
