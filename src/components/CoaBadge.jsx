import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import { purityText } from "@/lib/coa-page";

/**
 * Purity and "View COA" on a product card's image: the latest certificate of the
 * strength shown, from WooCommerce's COA Manager, opened on its own page
 * (app/coa/[batch]). Nothing is drawn for a strength without a certificate.
 * Never place it inside the card's link: it is a link of its own.
 */
export default function CoaBadge({ product, variant, className = "" }) {
  const record = variant?.coa;
  if (!record?.pdfUrl || !record.slug) return null;
  const purity = purityText(record.purity);

  return (
    <Link
      href={`/coa/${record.slug}`}
      prefetch={false}
      aria-label={`${purity ? `${purity} purity. ` : ""}View COA for ${product.name}${
        variant.label && variant.label !== "Standard" ? ` ${variant.label}` : ""
      }`}
      className={`hover:text-primary inline-flex min-h-7 items-center gap-1 rounded-full bg-white/95 py-1 pr-2.5 pl-1.5 font-sans text-[11px] leading-none font-bold whitespace-nowrap text-[var(--navy)] shadow-sm transition-colors sm:min-h-8 sm:gap-1.5 sm:pr-3 sm:pl-2 sm:text-[13px] ${className}`}
    >
      <BadgeCheck size={15} strokeWidth={2.3} aria-hidden="true" className="shrink-0 text-emerald-700" />
      {purity && <span className="tabular-nums">{purity}</span>}
      {/* The smallest phones have no room for "View". */}
      <span className="font-medium underline underline-offset-2">
        <span className="max-[359px]:hidden">View </span>COA
      </span>
    </Link>
  );
}
