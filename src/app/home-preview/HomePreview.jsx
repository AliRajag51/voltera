import PeptideIndex from "@/components/PeptideIndex";
import AnimatedIcon from "@/components/AnimatedIcon";
import CardSlider from "@/components/CardSlider";
import CTASection from "@/components/CTASection";
import Faqs from "@/components/Faqs";
import HeroVialStage from "@/components/HeroVialStage";
import TestingBadge from "@/components/TestingBadge";
// import FiveChecks from "@/components/FiveChecks";
import HowItWork from "@/components/HowItWork";

import ProductGrid from "@/components/ProductGrid";
import ProductVerification from "@/components/ProductVerification";
import ResearchShowcase from "@/components/ResearchShowcase";
import USShippingCoverage from "@/components/shipping/USShippingCoverage";
import ShopByCategory from "@/components/ShopByCategory";
import WhyChooseUs from "@/components/WhyChooseUs";

import {
  ArrowUpRight,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const trustPoints = [
  { value: "99%+", label: "Purity", icon: "/icons/content.json" },
  { value: "Same-Day", label: "Shipping", icon: "/icons/truck.json" },
  { value: "US Lab", label: "Tested", icon: "/icons/sterility.json" },
];

export default function HomePreview() {
  return (
    <main className="section-flow">
      <section
        aria-labelledby="hero-heading"
        className="voltera-floating-hero text-primary-dark relative isolate w-full overflow-hidden max-lg:flex max-lg:flex-col"
      >
        <div className="mx-auto grid w-full max-w-7xl items-center gap-3 px-4 pt-[84px] pb-2 max-lg:flex max-lg:flex-1 max-lg:flex-col max-lg:items-stretch sm:gap-5 sm:px-6 sm:pt-28 sm:pb-5 lg:min-h-[clamp(37rem,49vw,49rem)] lg:grid-cols-[minmax(0,1.06fr)_minmax(0,1fr)] lg:gap-8 lg:px-8 lg:pt-28 lg:pb-12">
          <div className="hero-copy w-full max-w-[640px] min-w-0">
            <TestingBadge className="mb-4 sm:mb-6" />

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

      <ProductGrid />
      <ShopByCategory />

      <section
        aria-label="Research collection"
        className="bg-white px-4 py-12 sm:px-6 md:py-16 lg:px-8"
      >
        <div className="collection-band relative isolate mx-auto grid aspect-[941/1672] max-w-7xl content-start items-start gap-6 overflow-hidden rounded-[20px] px-5 pt-10 text-center sm:aspect-auto sm:min-h-[900px] sm:px-10 md:aspect-auto md:min-h-[38vw] md:grid-cols-2 md:content-center md:items-center md:py-8 md:text-left lg:px-16 xl:min-h-[512px]">
          <Image
            src="/assets-v/precision-blue-sprays-mobile.png"
            fill
            sizes="100vw"
            alt="Floating PT-141 spray, VLS-3RT 10 MG vial and MT-2 spray"
            className="object-cover object-bottom md:hidden"
          />
          <Image
            src="/assets-v/precision-blue-sprays-desktop.png"
            fill
            sizes="(min-width: 1280px) 1280px, 100vw"
            alt="Floating PT-141 spray, VLS-3RT 10 MG vial and MT-2 spray"
            className="hidden object-fill md:block"
          />
          <div className="relative mx-auto w-full max-w-[490px] md:mx-0">
            <span className="text-muted mb-4 inline-flex items-center gap-3 font-sans text-xs font-bold tracking-[0.18em] uppercase">
              The full range
            </span>

            <h2
              id="collection-banner-heading"
              className="font-heading text-text text-[clamp(30px,7vw,44px)] leading-[1.12] font-semibold tracking-[-0.03em] md:text-[clamp(34px,3.6vw,50px)]"
            >
              More possibilities.{" "}
              <span className="text-primary">One standard.</span>
            </h2>

            <p className="text-muted mx-auto mt-5 max-w-[46ch] font-sans text-base leading-[1.6] sm:text-[17px] md:mx-0">
              A wide selection of research compounds in multiple strengths and
              formats, each backed by its own certificate of analysis.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 sm:mt-8 md:justify-start">
              <Link href="/shop" className="btn-hero-primary">
                Shop all products
                <ArrowUpRight size={18} strokeWidth={2} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <WhyChooseUs />

      <ResearchShowcase />

      <ProductVerification />

      <CardSlider />

      <HowItWork />

      <USShippingCoverage />

      <PeptideIndex />

      {/* <FiveChecks /> */}

      <Faqs />
      <CTASection />
    </main>
  );
}
