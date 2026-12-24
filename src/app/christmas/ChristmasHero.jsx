import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import AnimatedIcon from "@/components/AnimatedIcon";
import TestingBadge from "@/components/TestingBadge";
import BogoCountdown from "@/components/sales/BogoCountdown";
import { CUTOUTS } from "@/data/cutouts";
import scene from "@/app/home-preview/christmas.module.css";
import styles from "./christmas.module.css";

/*
 * The home preview's snow scene and the home page's own words, with the three
 * hero vials standing in the snow where the preview has its gift boxes.
 */

const trustPoints = [
  { value: "99%+", label: "Purity", icon: "/icons/content.json" },
  { value: "Same-Day", label: "Shipping", icon: "/icons/truck.json" },
  { value: "US Lab", label: "Tested", icon: "/icons/sterility.json" },
];

const vials = [
  { slug: "tesamorelin", name: "Tesamorelin", place: styles.left },
  { slug: "vls-2trz", name: "VLS-2TRZ", place: styles.right },
  { slug: "vls-3rt", name: "VLS-3RT", place: styles.front },
];

export default function ChristmasHero() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="voltera-floating-hero text-primary-dark relative isolate w-full overflow-hidden"
    >
      <div className="mx-auto grid w-full max-w-7xl items-center gap-3 px-4 pt-[84px] pb-24 sm:gap-5 sm:px-6 sm:pt-28 lg:min-h-[clamp(37rem,47vw,47rem)] lg:grid-cols-[minmax(0,1.06fr)_minmax(0,1fr)] lg:gap-8 lg:px-8 lg:pt-20 lg:pb-24">
        <div className="hero-copy relative z-[2] w-full max-w-[640px] min-w-0">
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
              className="hero-btn snow-cap hero-btn-gold inline-flex h-12 items-center justify-center gap-1.5 rounded-full px-2 text-sm font-bold whitespace-nowrap min-[360px]:text-[15px] sm:h-14 sm:gap-3 sm:px-8 sm:text-base"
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
              className="hero-btn snow-cap hero-btn-berry inline-flex h-12 items-center justify-center gap-1.5 rounded-full px-2 text-sm font-bold whitespace-nowrap min-[360px]:text-[15px] sm:h-14 sm:gap-3 sm:px-8 sm:text-base"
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

        <div className={`${scene.stage} ${styles.stage}`}>
          <Image
            src="/assets-v/christmas-tree.webp"
            alt=""
            width={560}
            height={840}
            priority
            sizes="(min-width: 1024px) 420px, 60vw"
            className={scene.tree}
          />
          {vials.map(({ slug, name, place }) => (
            <Image
              key={slug}
              src={CUTOUTS[slug]}
              alt={`Voltera Sciences ${name} vial`}
              width={444}
              height={916}
              priority
              sizes="(min-width: 1024px) 230px, 40vw"
              className={`${styles.vial} ${place}`}
            />
          ))}
          {/* Snow banked against the vials, so they stand in it. */}
          <Image
            src="/assets-v/snow-bank.webp"
            alt=""
            width={1400}
            height={220}
            sizes="760px"
            className={scene.bank}
          />
        </div>
      </div>

      <Image
        src="/assets-v/snow-scene.webp"
        alt=""
        width={2880}
        height={700}
        priority
        sizes="(min-width: 1024px) 100vw, 1100px"
        className={scene.field}
      />
      <span className={scene.melt} aria-hidden="true" />
    </section>
  );
}
