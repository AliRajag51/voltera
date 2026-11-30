"use client";

import { useEffect, useRef } from "react";
import {
  BadgeCheck,
  FileCheck2,
  FlaskConical,
  Headset,
  LockKeyhole,
  Truck,
} from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const features = [
  {
    title: "Premium Quality Standards",
    highlight: "99%+ purity",
    description:
      "99%+ purity and uncompromising standards, with every batch 8x tested.",
    icon: BadgeCheck,
  },
  {
    title: "Verified USA Lab Reports",
    highlight: "8X tested per batch",
    description:
      "Transparent COAs, independently tested by accredited US labs.",
    icon: FileCheck2,
  },
  {
    title: "Consistent Results",
    highlight: "COA on every batch",
    description:
      "The same testing and documentation for every batch, every single time.",
    icon: FlaskConical,
  },
  {
    title: "Fast Same-Day Shipping",
    highlight: "Free shipping $150+",
    description:
      "Eligible orders ship the same day. Free ground shipping at $150+.",
    icon: Truck,
  },
  {
    title: "Real People, Here to Help",
    highlight: "Human support",
    description:
      "Questions about a product, an order or a COA? Talk to our support team.",
    icon: Headset,
  },
  {
    title: "Payment You Can Trust",
    highlight: "Zelle · Venmo · Cards",
    description:
      "Secure payment options, including Zelle, Venmo and major cards.",
    icon: LockKeyhole,
  },
];

function FeatureCard({ feature }) {
  const Icon = feature.icon;

  return (
    <li data-feature-card className="why-card-box group">
      <div className="flex items-center justify-between gap-3">
        <span className="why-row-icon">
          <Icon aria-hidden="true" strokeWidth={1.6} className="size-5" />
        </span>
        <span className="why-card-highlight">{feature.highlight}</span>
      </div>

      <h3 className="font-heading text-text mt-4 text-[16px] leading-snug font-medium tracking-[-0.015em] sm:text-[17px]">
        {feature.title}
      </h3>

      <p className="text-muted mt-1.5 text-[13px] leading-relaxed sm:text-[14px]">
        {feature.description}
      </p>
    </li>
  );
}

export default function WhyChooseUs() {
  const sectionRef = useRef(null);
  const gridRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    const grid = gridRef.current;

    if (!section || !grid) return;

    const cards = gsap.utils.toArray(
      grid.querySelectorAll("[data-feature-card]"),
    );

    const ctx = gsap.context(() => {
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      if (reducedMotion) return;

      gsap.fromTo(
        cards,
        {
          opacity: 0,
          y: 24,
        },
        {
          opacity: 1,
          y: 0,
          duration: 0.64,
          stagger: 0.08,
          ease: "power2.out",
          scrollTrigger: {
            trigger: section,
            start: "top 80%",
            once: true,
          },
        },
      );
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="why"
      aria-labelledby="why-title"
      className="why-band relative isolate overflow-hidden px-4 py-14 sm:px-6 md:py-20 lg:px-8"
    >
      <div className="relative mx-auto w-full max-w-7xl">
        <header className="mx-auto mb-5 max-w-[760px] text-center md:mb-8">
          <h2 id="why-title" className="section-heading">
            Why choose{" "}
            <span className="hero-gradient-text inline-block">
              Voltera Sciences.
            </span>
          </h2>
        </header>

        <ul
          ref={gridRef}
          className="mx-auto grid max-w-6xl gap-2.5 sm:grid-cols-2 sm:gap-[15px] lg:grid-cols-3"
        >
          {features.map((feature) => (
            <FeatureCard
              key={feature.title}
              feature={feature}
            />
          ))}
        </ul>
      </div>
    </section>
  );
}
