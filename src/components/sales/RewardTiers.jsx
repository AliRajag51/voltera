import Image from "next/image";
import { Check, Truck, Zap } from "lucide-react";

/*
 * Sales page: what an order earns on top of the BOGO. WooCommerce gives both
 * rewards itself, counting what is paid after discounts.
 */

const TIERS = [
  {
    spend: "$150",
    gift: "3ml",
    vial: "/pngs/vials/reconstitution-water-3ml.png",
    shipping: "Free ground shipping",
    icon: Truck,
  },
  {
    spend: "$250",
    gift: "10ml",
    vial: "/pngs/vials/reconstitution-water-10ml.png",
    shipping: "Free two-day priority shipping",
    icon: Zap,
    best: true,
  },
];

function Reward({ icon: Icon, best, children }) {
  return (
    <li className="flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className={`grid size-7 shrink-0 place-items-center rounded-full ${
          best ? "bg-[#F1CA7D] text-[#2e1f06]" : "bg-[#152e4d] text-white"
        }`}
      >
        <Icon size={15} strokeWidth={2.4} />
      </span>
      <span
        className={`font-sans text-[14.5px] leading-snug font-semibold sm:text-[15.5px] ${
          best ? "text-white" : "text-primary"
        }`}
      >
        {children}
      </span>
    </li>
  );
}

function Tier({ spend, gift, vial, shipping, icon, best = false }) {
  return (
    <li
      className={`relative isolate flex min-h-[212px] min-w-0 overflow-hidden rounded-[24px] sm:min-h-[272px] sm:rounded-[28px] ${
        best
          ? "bg-[#061538] bg-[radial-gradient(75%_90%_at_84%_62%,#2f62b8_0%,#163a7f_42%,transparent_80%)] text-white shadow-[0_20px_44px_rgba(11,28,62,0.24)]"
          : "border border-[#cfe0ef] bg-[radial-gradient(70%_90%_at_84%_62%,#cfe3f6_0%,#e9f3fc_46%,#fff_88%)] shadow-[0_14px_34px_rgba(21,46,77,0.09)]"
      }`}
    >
      <div className="flex min-w-0 flex-1 flex-col justify-center py-6 pl-5 sm:py-8 sm:pl-8">
        <p
          className={`m-0 font-sans text-[13px] font-semibold sm:text-[14px] ${
            best ? "text-[#F1CA7D]" : "text-[#80590F]"
          }`}
        >
          Spend
        </p>
        <p
          className={`font-heading m-0 text-[clamp(44px,5.2vw,64px)] leading-none font-semibold tracking-[-0.045em] ${
            best ? "text-white" : "text-primary"
          }`}
        >
          {spend}
          <span className={best ? "text-[#F1CA7D]" : "text-[#ca8b30]"}>+</span>
        </p>

        <ul className="m-0 mt-5 grid list-none gap-3 p-0">
          <Reward icon={Check} best={best}>
            Free {gift} Reconstitution Water
          </Reward>
          <Reward icon={icon} best={best}>
            {shipping}
          </Reward>
        </ul>
      </div>

      <div className="relative w-[112px] shrink-0 sm:w-[176px]" aria-hidden="true">
        <span
          className={`absolute bottom-[26px] left-1/2 h-5 w-[78%] -translate-x-1/2 rounded-[50%] blur-md sm:bottom-[30px] ${
            best ? "bg-[#010a24]/75" : "bg-[#152e4d]/25"
          }`}
        />
        <Image
          src={vial}
          alt=""
          width={444}
          height={916}
          sizes="(max-width: 640px) 84px, 112px"
          className={`absolute bottom-7 left-1/2 h-auto -translate-x-1/2 sm:bottom-8 ${
            best ? "w-[78px] sm:w-[106px]" : "w-[66px] sm:w-[86px]"
          }`}
        />
      </div>
    </li>
  );
}

export default function RewardTiers() {
  return (
    <section
      aria-labelledby="reward-tiers-heading"
      className="px-2.5 pt-10 pb-4 sm:px-6 sm:pt-14 sm:pb-6 lg:px-10"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 px-2 text-center sm:mb-8">
          <h2
            id="reward-tiers-heading"
            className="font-heading text-primary m-0 text-[clamp(30px,4vw,48px)] leading-[1.08] font-semibold tracking-[-0.04em] text-balance"
          >
            More value.{" "}
            <span className="hero-gradient-text inline-block">More rewards.</span>
          </h2>
          <p className="text-muted m-0 mx-auto mt-3 max-w-[46ch] font-sans text-[15px] leading-[1.6] sm:text-[17px]">
            Reconstitution Water and shipping are on us when your order reaches either
            mark. Both are added automatically.
          </p>
        </div>

        <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-2 md:gap-5">
          {TIERS.map((tier) => (
            <Tier key={tier.spend} {...tier} />
          ))}
        </ul>

        <p className="text-muted m-0 mt-4 px-2 text-center font-sans text-[13px] leading-[1.6]">
          Order totals are counted after discounts. One Reconstitution Water reward per
          order. Research use only.
        </p>
      </div>
    </section>
  );
}
