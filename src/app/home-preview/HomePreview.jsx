import PeptideIndex from "@/components/PeptideIndex";
import CardSlider from "@/components/CardSlider";
import CTASection from "@/components/CTASection";
import Faqs from "@/components/Faqs";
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
import Christmas from "./Christmas";

export default function HomePreview({ serverNow }) {
  return (
    <main className="section-flow">
      <Christmas serverNow={serverNow} />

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
