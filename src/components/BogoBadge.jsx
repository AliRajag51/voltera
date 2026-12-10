"use client";

import { useCatalog } from "@/context/CatalogContext";

/*
 * "BOGO DEAL", shown on every product the running buy-one-get-one offer covers
 * and on nothing at all while no offer is running. Pass the position (for
 * example "absolute top-3 left-3 z-20") as className.
 */
export default function BogoBadge({ product, className = "" }) {
  const { isBogo } = useCatalog();
  if (!isBogo(product)) return null;

  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-lg border border-[#D8B46A]/70 bg-[#0b1c3e] px-2.5 py-1.5 font-sans text-[10px] leading-none font-bold tracking-wide whitespace-nowrap text-[#F5D694] shadow-[0_3px_10px_rgba(0,0,0,0.25)] sm:text-[11px] ${className}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-[#F1CA7D]" />
      BOGO DEAL
    </span>
  );
}
