"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Fingerprint,
  FlaskConical,
  Scale,
  Atom,
  ShieldCheck,
  Microscope,
  TestTube,
  Biohazard,
  ArrowUpRight,
} from "lucide-react";

// Test names and methods follow the ILS Laboratories COA (lot RT10-11032026).
const researchFeatures = [
  { title: "Identity Verification", description: "HPLC-RTM", icon: Fingerprint },
  { title: "Peptide Purity", description: "HPLC", icon: FlaskConical },
  { title: "Net Peptide Content", description: "Measured mg per vial", icon: Scale },
  { title: "Fentanyl Screen", description: "Immunoassay", icon: ShieldCheck },
  { title: "Heavy Metals", description: "ICP-MS: As, Cd, Pb, Hg, Cr", icon: Atom },
  { title: "Sterility Testing", description: "PCR", icon: TestTube },
  { title: "Endotoxin Testing", description: "USP <85>", icon: Biohazard },
  { title: "HPLC Conformity", description: "Two samples compared", icon: Microscope },
];

// Same orbit on every screen size; the stage just scales.
const positions = [
  { x: 50, y: 14 },
  { x: 80, y: 25 },
  { x: 87, y: 50 },
  { x: 80, y: 75 },
  { x: 50, y: 86 },
  { x: 20, y: 75 },
  { x: 13, y: 50 },
  { x: 20, y: 25 },
];

function ResearchFeature({ feature, position, index }) {
  const Icon = feature.icon;
  // Tests in the top half put their title above the icon, so the gold
  // line from the logo never runs through the text.
  const titleAbove = position.y < 50;

  return (
    <article
      style={{
        "--node-x": `${position.x}%`,
        "--node-y": `${position.y}%`,
        "--node-delay": `${200 + index * 90}ms`,
      }}
      className={`research-node group absolute top-[var(--node-y)] left-[var(--node-x)] flex w-[96px] min-w-0 items-center gap-1.5 text-center sm:w-[150px] sm:gap-2.5 lg:w-[210px] ${
        titleAbove ? "research-node--above flex-col-reverse" : "flex-col"
      }`}
    >
      <div className="research-node-icon relative flex size-[46px] items-center justify-center sm:size-[64px] lg:size-[76px]">
        <span aria-hidden="true" className="research-node-ring absolute inset-0 rounded-full" />

        <span className="bg-primary relative flex size-[38px] items-center justify-center rounded-full text-white shadow-[0_10px_20px_-10px_rgba(21,46,77,0.45)] transition-transform duration-300 group-hover:scale-105 sm:size-[54px] lg:size-[64px]">
          <Icon
            aria-hidden="true"
            strokeWidth={1.7}
            className="size-[18px] transition-transform duration-300 group-hover:scale-110 sm:size-6 lg:size-7"
          />
        </span>
      </div>

      <h3 className="text-primary group-hover:text-secondary-dark font-sans text-[11px] leading-tight font-extrabold transition-colors duration-300 sm:text-[15px] lg:text-[17px]">
        {feature.title}
      </h3>
    </article>
  );
}

// Gold spokes drawn in real pixels: each one starts on the logo's outer
// shell and stops on the test icon's outer ring, never entering either.
function ResearchConnections({ geometry }) {
  const { width, height, portalRadius, iconRadius } = geometry;
  if (!width || !height) return null;

  const cx = width / 2;
  const cy = height / 2;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      {positions.map((position, index) => {
        const nx = (position.x / 100) * width;
        const ny = (position.y / 100) * height;
        const length = Math.hypot(nx - cx, ny - cy);
        if (length <= portalRadius + iconRadius) return null;

        const ux = (nx - cx) / length;
        const uy = (ny - cy) / length;

        return (
          <line
            key={index}
            x1={cx + ux * portalRadius}
            y1={cy + uy * portalRadius}
            x2={nx - ux * iconRadius}
            y2={ny - uy * iconRadius}
            className="research-line"
          />
        );
      })}
    </svg>
  );
}

function CenterPortal() {
  return (
    <div className="research-portal relative mx-auto flex size-[132px] items-center justify-center sm:size-[230px] lg:size-[290px]">
      {/* Outer shell: very light gold */}
      <span aria-hidden="true" className="research-shell research-shell--outer absolute inset-0 rounded-full" />

      {/* Inner shell: thin light gold line */}
      <span aria-hidden="true" className="research-shell research-shell--inner absolute inset-2 rounded-full sm:inset-4" />

      <div className="relative flex size-[94px] flex-col items-center justify-center rounded-full bg-white p-3 shadow-[0_15px_35px_rgba(1,17,59,0.15)] sm:size-[165px] sm:p-6 lg:size-[195px]">
        <div className="relative h-[46px] w-full sm:h-[90px] lg:h-[105px]">
          <Image
            src="/assets-v/voltera-black.png"
            alt="Voltera Sciences"
            fill
            sizes="(min-width: 1024px) 150px, (min-width: 640px) 120px, 70px"
            className="object-contain"
          />
        </div>

        <span className="mt-1.5 h-[2px] w-8 rounded-full bg-[linear-gradient(90deg,#eac46e,#ffecac,#eac46e)] sm:mt-3 sm:w-12" />
      </div>
    </div>
  );
}

export default function ResearchShowcase() {
  const stageRef = useRef(null);
  const [inView, setInView] = useState(false);
  const [geometry, setGeometry] = useState({
    width: 0,
    height: 0,
    portalRadius: 0,
    iconRadius: 0,
  });

  // Measure the stage, logo shell and icon size so the spokes fit exactly.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const measure = () => {
      const portal = stage.querySelector(".research-portal");
      const icon = stage.querySelector(".research-node-icon");
      setGeometry({
        width: stage.clientWidth,
        height: stage.clientHeight,
        portalRadius: portal ? portal.offsetWidth / 2 : 0,
        iconRadius: icon ? icon.offsetWidth / 2 : 0,
      });
    };

    measure();
    const frame = requestAnimationFrame(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    window.addEventListener("resize", measure);
    window.addEventListener("load", measure);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("load", measure);
    };
  }, []);

  // Start the reveal once the orbit scrolls into view.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    if (!("IntersectionObserver" in window)) {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );

    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      aria-labelledby="research-showcase-heading"
      className="relative isolate overflow-hidden bg-white px-4 py-12 sm:px-6 md:py-16 lg:px-8"
    >
      <div className="relative mx-auto max-w-7xl">
        <header className="mx-auto max-w-[750px] text-center">
          <h2 id="research-showcase-heading" className="section-heading">
            Precision at <span className="text-secondary">Every Level.</span>
          </h2>
        </header>

        <div
          ref={stageRef}
          data-inview={inView}
          className="research-stage relative mx-auto mt-6 h-[440px] max-w-[1050px] sm:h-[600px] md:mt-10 lg:h-[680px]"
        >
          <ResearchConnections geometry={geometry} />

          <div className="absolute inset-0 flex items-center justify-center">
            <CenterPortal />
          </div>

          {researchFeatures.map((feature, index) => (
            <ResearchFeature
              key={feature.title}
              feature={feature}
              position={positions[index]}
              index={index}
            />
          ))}
        </div>

        <div className="relative mt-6 flex flex-col items-center gap-4 text-center lg:mt-8">
          <Link href="/coa" className="btn-hero-primary">
            Explore COA Library
            <ArrowUpRight size={18} strokeWidth={1.8} />
          </Link>
        </div>
      </div>
    </section>
  );
}
